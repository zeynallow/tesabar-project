import { Head, useForm, usePage } from '@inertiajs/react';
import { Sparkles } from 'lucide-react';
import { FormEventHandler, useEffect } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageProps } from '@/types';

type InvitationPageProps = {
    invitation: {
        email: string;
        role: string;
        token: string;
        tenant_name: string | null;
        inviter_name: string | null;
        expires_at: string | null;
    };
    already_authenticated: boolean;
} & Record<string, unknown>;

export default function InvitationShow() {
    const { props } = usePage<PageProps<InvitationPageProps>>();
    const { invitation, already_authenticated, errors: pageErrors } = props as PageProps<InvitationPageProps> & {
        errors: Record<string, string>;
    };

    useEffect(() => {
        document.documentElement.classList.add('dark');
    }, []);

    const form = useForm({
        name: '',
        password: '',
        password_confirmation: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        form.post(route('invitations.accept', { token: invitation.token }));
    };

    return (
        <div className="min-h-screen bg-background text-foreground">
            <Head title="Accept invitation" />
            <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
                <div className="mb-6 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                        <Sparkles className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-semibold tracking-tight">Tesabar</span>
                </div>

                <div className="rounded-lg border border-border bg-card p-6 shadow-lg">
                    <h1 className="text-lg font-semibold tracking-tight">
                        Join {invitation.tenant_name ?? 'the workspace'}
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {invitation.inviter_name ?? 'A teammate'} invited{' '}
                        <span className="text-foreground">{invitation.email}</span> as{' '}
                        <span className="text-foreground">{invitation.role}</span>.
                    </p>

                    {already_authenticated ? (
                        <div className="mt-4 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                            You're signed in. Please sign out first to accept this invitation.
                        </div>
                    ) : (
                        <form onSubmit={submit} className="mt-5 space-y-4">
                            <div className="space-y-1.5">
                                <Label>Email</Label>
                                <Input value={invitation.email} disabled />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="name">Your name</Label>
                                <Input
                                    id="name"
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    autoComplete="name"
                                    autoFocus
                                />
                                {form.errors.name ? <p className="text-xs text-destructive">{form.errors.name}</p> : null}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="password">Password</Label>
                                <Input
                                    id="password"
                                    type="password"
                                    value={form.data.password}
                                    onChange={(e) => form.setData('password', e.target.value)}
                                    autoComplete="new-password"
                                />
                                {form.errors.password ? <p className="text-xs text-destructive">{form.errors.password}</p> : null}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="password_confirmation">Confirm password</Label>
                                <Input
                                    id="password_confirmation"
                                    type="password"
                                    value={form.data.password_confirmation}
                                    onChange={(e) => form.setData('password_confirmation', e.target.value)}
                                    autoComplete="new-password"
                                />
                            </div>
                            {pageErrors?.email ? <p className="text-xs text-destructive">{pageErrors.email}</p> : null}
                            <Button type="submit" className="w-full" disabled={form.processing}>
                                {form.processing ? 'Creating account…' : 'Accept & create account'}
                            </Button>
                        </form>
                    )}
                </div>

                <p className="mt-4 text-center text-xs text-muted-foreground">
                    Invitation expires {invitation.expires_at ? new Date(invitation.expires_at).toLocaleDateString() : '—'}.
                </p>
            </div>
        </div>
    );
}
