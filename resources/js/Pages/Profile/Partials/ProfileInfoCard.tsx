import { Link, useForm, usePage } from '@inertiajs/react';
import { FormEventHandler } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageProps } from '@/types';

interface Props {
    mustVerifyEmail: boolean;
    status?: string;
}

export function ProfileInfoCard({ mustVerifyEmail, status }: Props) {
    const { props } = usePage<PageProps>();
    const user = props.auth.user!;

    const { data, setData, patch, errors, processing, recentlySuccessful } = useForm({
        name: user.name,
        email: user.email,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        patch(route('profile.update'));
    };

    const unverified = mustVerifyEmail && user.email_verified_at == null;

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">Profile information</CardTitle>
                <CardDescription>Update your account name and email address.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={submit} className="space-y-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="name">Name</Label>
                        <Input id="name" value={data.name} onChange={(e) => setData('name', e.target.value)} autoComplete="name" />
                        {errors.name ? <p className="text-xs text-destructive">{errors.name}</p> : null}
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" type="email" value={data.email} onChange={(e) => setData('email', e.target.value)} autoComplete="email" />
                        {errors.email ? <p className="text-xs text-destructive">{errors.email}</p> : null}
                    </div>

                    {unverified ? (
                        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                            Your email is unverified.{' '}
                            <Link
                                href={route('verification.send')}
                                method="post"
                                as="button"
                                className="underline underline-offset-2 hover:text-amber-100"
                            >
                                Resend verification
                            </Link>
                            {status === 'verification-link-sent' ? (
                                <span className="ml-1 text-emerald-300">Sent.</span>
                            ) : null}
                        </div>
                    ) : null}

                    <div className="flex items-center gap-3">
                        <Button type="submit" disabled={processing} size="sm">
                            {processing ? 'Saving…' : 'Save'}
                        </Button>
                        {recentlySuccessful ? (
                            <span className="text-xs text-muted-foreground">Saved.</span>
                        ) : null}
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
