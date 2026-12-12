declare module 'node:sqlite' {
    interface StatementSync {
        all(...params: unknown[]): unknown[];
        get(...params: unknown[]): unknown;
        run(...params: unknown[]): unknown;
    }
    export class DatabaseSync {
        constructor(path: string, options?: { readOnly?: boolean });
        exec(sql: string): void;
        prepare(sql: string): StatementSync;
        close(): void;
    }
}
