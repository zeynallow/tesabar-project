import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Crown, Mail, ShieldCheck, User as UserIcon, X } from 'lucide-react';
import { FormEventHandler } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { PageProps } from '@/types';

import { SettingsNav } from './settings-nav';

type Role = 'owner' | 'admin' | 'member';

type Member = {
    id: number;
    name: string;
    email: string;
    role: Role;
    is_self: boolean;
    joined_at: string | null;
};

type Invitation = {
    id: number;
    email: string;
    role: Role;
    invited_by: string | null;
    expires_at: string | null;
    created_at: string | null;
};

type RoleOption = { value: 'admin' | 'member'; label: string; description: string };

type TeamPageProps = {
    members: Member[];
    invitations: Invitation[];
    roles: RoleOption[];
    can: { manage: boolean; transfer_ownership: boolean };
} & Record<string, unknown>;

const selectClass =
    'flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

const ROLE_META: Record<Role, { icon: typeof UserIcon; color: string }> = {
    owner: { icon: Crown, color: 'text-amber-300' },
    admin: { icon: ShieldCheck, color: 'text-indigo-300' },
    member: { icon: UserIcon, color: 'text-slate-400' },
};

export default function TeamSettings() {
    const { props } = usePage<PageProps<TeamPageProps>>();
    const { members, invitations, roles, can } = props;

    const form = useForm({ email: '', role: 'member' as 'admin' | 'member' });

    const invite: FormEventHandler = (e) => {
        e.preventDefault();
        form.post(route('settings.team.invite'), {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    };

    const changeRole = (member: Member, role: 'admin' | 'member') => {
        router.patch(
            route('settings.team.update-role', { user: member.id }),
            { role },
            { preserveScroll: true },
        );
    };

    const removeMember = (member: Member) => {
        if (!confirm(`Remove ${member.name} from the team?`)) return;
        router.delete(route('settings.team.remove-member', { user: member.id }), { preserveScroll: true });
    };

    const resendInvite = (i: Invitation) => {
        router.post(route('settings.team.resend-invite', { invitation: i.id }), {}, { preserveScroll: true });
    };

    const cancelInvite = (i: Invitation) => {
        if (!confirm(`Cancel invitation to ${i.email}?`)) return;
        router.delete(route('settings.team.cancel-invite', { invitation: i.id }), { preserveScroll: true });
    };

    return (
        <DashboardLayout title="Settings" description="Manage your workspace, snippet and team.">
            <Head title="Team" />
            <SettingsNav current="team" />

            {can.manage ? (
                <Card className="mb-4">
                    <CardHeader>
                        <CardTitle className="text-base">Invite a teammate</CardTitle>
                        <CardDescription>They'll receive an email with a sign-up link valid for 7 days.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={invite} className="grid gap-3 sm:grid-cols-[1fr_180px_auto] sm:items-end">
                            <div className="space-y-1.5">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={form.data.email}
                                    onChange={(e) => form.setData('email', e.target.value)}
                                    placeholder="teammate@company.com"
                                />
                                {form.errors.email ? <p className="text-xs text-destructive">{form.errors.email}</p> : null}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="role">Role</Label>
                                <select
                                    id="role"
                                    className={selectClass}
                                    value={form.data.role}
                                    onChange={(e) => form.setData('role', e.target.value as 'admin' | 'member')}
                                >
                                    {roles.map((r) => (
                                        <option key={r.value} value={r.value}>{r.label}</option>
                                    ))}
                                </select>
                            </div>
                            <Button type="submit" size="sm" disabled={form.processing}>
                                {form.processing ? 'Sending…' : 'Send invite'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            ) : null}

            <Card className="mb-4">
                <CardHeader>
                    <CardTitle className="text-base">Members ({members.length})</CardTitle>
                    <CardDescription>People with access to this workspace.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 pt-0">
                    {members.map((m) => {
                        const Icon = ROLE_META[m.role].icon;
                        return (
                            <div key={m.id} className="flex items-center gap-3 rounded-md border border-border/60 px-3 py-2">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-xs font-medium">
                                    {m.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium">
                                        {m.name}
                                        {m.is_self ? <span className="ml-2 text-xs text-muted-foreground">(you)</span> : null}
                                    </p>
                                    <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                                </div>
                                <Badge variant="outline" className="gap-1 font-normal">
                                    <Icon className={`h-3 w-3 ${ROLE_META[m.role].color}`} />
                                    {m.role}
                                </Badge>
                                {can.manage && !m.is_self && m.role !== 'owner' ? (
                                    <div className="flex items-center gap-1">
                                        <select
                                            className={`${selectClass} h-7 w-24 text-xs`}
                                            value={m.role}
                                            onChange={(e) => changeRole(m, e.target.value as 'admin' | 'member')}
                                        >
                                            <option value="admin">Admin</option>
                                            <option value="member">Member</option>
                                        </select>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7 text-destructive hover:text-destructive"
                                            onClick={() => removeMember(m)}
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                ) : null}
                            </div>
                        );
                    })}
                </CardContent>
            </Card>

            {invitations.length > 0 ? (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Pending invitations ({invitations.length})</CardTitle>
                        <CardDescription>Invitations not yet accepted.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2 pt-0">
                        {invitations.map((i) => (
                            <div key={i.id} className="flex items-center gap-3 rounded-md border border-border/60 px-3 py-2">
                                <Mail className="h-4 w-4 text-muted-foreground" />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm">{i.email}</p>
                                    <p className="truncate text-xs text-muted-foreground">
                                        Invited by {i.invited_by ?? 'unknown'} · expires {i.expires_at ? new Date(i.expires_at).toLocaleDateString() : '—'}
                                    </p>
                                </div>
                                <Badge variant="outline" className="font-normal">{i.role}</Badge>
                                {can.manage ? (
                                    <div className="flex items-center gap-1">
                                        <Button type="button" variant="ghost" size="sm" onClick={() => resendInvite(i)}>
                                            Resend
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7 text-destructive hover:text-destructive"
                                            onClick={() => cancelInvite(i)}
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                ) : null}
                            </div>
                        ))}
                    </CardContent>
                </Card>
            ) : null}
        </DashboardLayout>
    );
}
