import type { AnchorHTMLAttributes, ReactNode } from 'react';

type NavState = { isActive: boolean };

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
    to: string;
    children?: ReactNode;
}

interface NavLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className' | 'children'> {
    to: string;
    className?: string | ((state: NavState) => string);
    children?: ReactNode | ((state: NavState) => ReactNode);
}

export function isActivePath(to: string, address: string): boolean {
    const path = address.replace(/^\/vi(?=\/blog(\/|$))/, '');
    if (to === '/') return path === '/';
    return path === to || path.startsWith(`${to}/`);
}

export function useLocation(): { pathname: string } {
    return { pathname: window.location.pathname };
}

export function Link({ to, children, ...rest }: LinkProps) {
    return (
        <a href={to} {...rest}>
            {children}
        </a>
    );
}

export function NavLink({ to, className, children, ...rest }: NavLinkProps) {
    const state = { isActive: isActivePath(to, window.location.pathname) };
    return (
        <a
            href={to}
            aria-current={state.isActive ? 'page' : undefined}
            className={typeof className === 'function' ? className(state) : className}
            {...rest}
        >
            {typeof children === 'function' ? children(state) : children}
        </a>
    );
}
