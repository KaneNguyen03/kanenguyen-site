import { api, isApiError } from '@/lib/api';
import {
    Badge,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    Input,
    Label,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Textarea,
} from '@ottabase/ui';
import { listEmailTemplates } from '@ottabase/email';
import { EMAIL_PROVIDERS, type EmailProvider, type EmailStream } from '@ottabase/email/streams';
import { AlertCircle, Mail } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

/** What GET /api/email/providers answers. Labels and requirements are `EMAIL_PROVIDERS`. */
interface EmailSetup {
    providers?: Partial<Record<EmailProvider, { available: boolean }>>;
    streams?: Partial<Record<EmailStream, { provider: EmailProvider | null; error: string | null }>>;
}

const PROVIDER_KEYS = Object.keys(EMAIL_PROVIDERS) as EmailProvider[];

const PROVIDER_NOTE: Record<EmailProvider, string> = {
    'dev-trap': 'KV-backed local inbox, nothing is delivered. View it at /admin/infrastructure/dev-mail.',
    cloudflare: 'The Worker send_email binding. No API key. Transactional mail only.',
    nodemailer: 'SMTP over TCP. Node.js only, not Cloudflare Workers.',
    ses: 'HTTP API, edge compatible.',
    resend: 'HTTP API, edge compatible.',
};

const STREAMS: Array<{ id: EmailStream; label: string; what: string }> = [
    {
        id: 'transactional',
        label: 'Transactional',
        what: 'Sign-in links, password resets, invites, receipts, ticket replies and alerts.',
    },
    {
        id: 'bulk',
        label: 'Bulk',
        what: 'Campaigns, newsletters, lifecycle sequences and status page posts. Never sent through Cloudflare Email Service, which carries transactional mail only.',
    },
];

type SendProvider = EmailProvider | 'auto';
type SendResult = { email: string; ok: boolean; provider?: string; error?: string };

/**
 * Admin > Infrastructure > Email: platform-admin surface over /api/email/{providers,test}.
 * Shows which provider carries each mail stream and sends a test email to verify delivery.
 * Template authoring/preview lives in the (non-privileged) email demo; this page is the
 * operational test.
 */
export function AdminEmailPage() {
    const templates = useMemo(() => listEmailTemplates(), []);
    const [setup, setSetup] = useState<EmailSetup>({});
    const [recipients, setRecipients] = useState('');
    const [template, setTemplate] = useState(templates[0] || 'default');
    const [subject, setSubject] = useState('Ottabase test email');
    const [provider, setProvider] = useState<SendProvider>('auto');
    const [stream, setStream] = useState<EmailStream>('transactional');
    const [status, setStatus] = useState<
        | { state: 'idle' }
        | { state: 'sending' }
        | { state: 'success'; results: SendResult[] }
        | { state: 'error'; message: string }
    >({ state: 'idle' });

    useEffect(() => {
        api<EmailSetup>('/api/email/providers')
            .then(setSetup)
            .catch(() => {});
    }, []);

    const handleSend = async () => {
        const list = recipients
            .split(/[\s,;]+/)
            .map((v) => v.trim())
            .filter(Boolean);
        if (!list.length) {
            setStatus({ state: 'error', message: 'Provide at least one recipient email.' });
            return;
        }
        setStatus({ state: 'sending' });
        try {
            const res = await api<{ results: SendResult[] }>('/api/email/test', {
                method: 'POST',
                body: { recipients: list, template, subject, provider, stream },
            });
            setStatus({ state: 'success', results: res.results || [] });
        } catch (err) {
            const message = isApiError(err) ? err.message : err instanceof Error ? err.message : 'Failed to send';
            setStatus({ state: 'error', message });
        }
    };

    return (
        <div className="space-y-8">
            <div className="space-y-1.5">
                <h1 className="text-2xl font-semibold tracking-[-0.015em]">Email</h1>
                <p className="max-w-3xl text-muted-foreground">
                    Check which provider carries each kind of mail and send a test email to verify delivery.
                </p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-[0.9375rem] font-semibold">Mail streams</CardTitle>
                    <CardDescription>
                        Mail leaves on one of two streams, each through its own provider. Set EMAIL_PROVIDER or
                        EMAIL_BULK_PROVIDER to name one when several are configured.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                    {STREAMS.map(({ id, label, what }) => {
                        const pick = setup.streams?.[id];
                        return (
                            <div key={id} className="space-y-1.5">
                                <div className="flex items-center justify-between gap-3">
                                    <strong>{label}</strong>
                                    <Badge
                                        variant="outline"
                                        className={`rounded-full border-transparent bg-background ring-1 ring-border ${
                                            pick?.provider ? 'text-success' : 'text-muted-foreground'
                                        }`}
                                    >
                                        {pick?.provider ? EMAIL_PROVIDERS[pick.provider].label : 'No provider'}
                                    </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground">{what}</p>
                                {pick?.error ? <p className="text-xs text-destructive-text">{pick.error}</p> : null}
                            </div>
                        );
                    })}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-[0.9375rem] font-semibold">Send a test email</CardTitle>
                    <CardDescription>
                        Goes the way real mail of that stream goes. A provider that may not carry the stream is refused,
                        never swapped for another.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-4">
                        <div className="space-y-2 md:col-span-1">
                            <Label>Stream</Label>
                            <Select value={stream} onValueChange={(v) => setStream(v as EmailStream)}>
                                <SelectTrigger className="bg-background">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {STREAMS.map((s) => (
                                        <SelectItem key={s.id} value={s.id}>
                                            {s.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2 md:col-span-1">
                            <Label>Provider</Label>
                            <Select value={provider} onValueChange={(v) => setProvider(v as SendProvider)}>
                                <SelectTrigger className="bg-background">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="auto">Auto (the stream's provider)</SelectItem>
                                    {PROVIDER_KEYS.map((key) => (
                                        <SelectItem key={key} value={key}>
                                            {EMAIL_PROVIDERS[key].label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2 md:col-span-1">
                            <Label>Template</Label>
                            <Select value={template} onValueChange={setTemplate}>
                                <SelectTrigger className="bg-background">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {templates.map((name) => (
                                        <SelectItem key={name} value={name}>
                                            {name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2 md:col-span-1">
                            <Label htmlFor="subject">Subject</Label>
                            <Input
                                id="subject"
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                                className="bg-background"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="recipients">Recipients</Label>
                        <Textarea
                            id="recipients"
                            value={recipients}
                            onChange={(e) => setRecipients(e.target.value)}
                            placeholder="you@example.com, teammate@example.com"
                            className="min-h-[80px] bg-background font-mono text-xs"
                        />
                    </div>

                    <Button onClick={handleSend} disabled={status.state === 'sending'} className="gap-2">
                        <Mail className="h-4 w-4" />
                        {status.state === 'sending' ? 'Sending…' : 'Send test email'}
                    </Button>

                    {status.state === 'error' && (
                        <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                            {status.message}
                        </div>
                    )}
                    {status.state === 'success' && (
                        <div className="rounded-lg bg-background p-3 text-sm ring-1 ring-border">
                            <div className="mb-2 text-[0.6875rem] font-medium uppercase tracking-wide text-muted-foreground">
                                Results
                            </div>
                            <ul className="space-y-1">
                                {status.results.map((r) => (
                                    <li key={r.email}>
                                        {r.email}: {r.ok ? 'Sent' : 'Failed'}
                                        {r.provider ? ` (${r.provider})` : ''}
                                        {r.error ? `: ${r.error}` : ''}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-[0.9375rem] font-semibold">Provider configuration</CardTitle>
                    <CardDescription>
                        Providers are configured through bindings, environment variables and secrets.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                    {PROVIDER_KEYS.map((key) => {
                        const info = EMAIL_PROVIDERS[key];
                        const available = setup.providers?.[key]?.available;
                        return (
                            <div key={key} className="space-y-1.5">
                                <div className="flex items-center justify-between gap-3">
                                    <strong>{info.label}</strong>
                                    <Badge
                                        variant="outline"
                                        className={`rounded-full border-transparent bg-background ring-1 ring-border ${
                                            available ? 'text-success' : 'text-muted-foreground'
                                        }`}
                                    >
                                        {available ? 'Configured' : 'Not configured'}
                                    </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {PROVIDER_NOTE[key]} Carries {info.streams.join(' and ')} mail. Needs{' '}
                                    {info.requires}.
                                </p>
                            </div>
                        );
                    })}
                </CardContent>
            </Card>
        </div>
    );
}
