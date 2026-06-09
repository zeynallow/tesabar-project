import { useForm } from '@inertiajs/react';
import { AlertTriangle } from 'lucide-react';
import { FormEventHandler, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function DeleteAccountCard() {
    const [confirming, setConfirming] = useState(false);
    const passwordInput = useRef<HTMLInputElement>(null);

    const { data, setData, delete: destroy, processing, reset, errors, clearErrors } = useForm({
        password: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => close(),
            onError: () => passwordInput.current?.focus(),
            onFinish: () => reset(),
        });
    };

    const close = () => {
        setConfirming(false);
        clearErrors();
        reset();
    };

    return (
        <Card className="border-destructive/40">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base text-destructive">
                    <AlertTriangle className="h-4 w-4" />
                    Delete account
                </CardTitle>
                <CardDescription>
                    Once deleted, all resources and data are permanently removed.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {!confirming ? (
                    <Button type="button" variant="destructive" size="sm" onClick={() => setConfirming(true)}>
                        Delete account
                    </Button>
                ) : (
                    <form onSubmit={submit} className="space-y-3 rounded-md border border-destructive/40 bg-destructive/5 p-3">
                        <p className="text-sm">
                            This action cannot be undone. Enter your password to confirm.
                        </p>
                        <div className="space-y-1.5">
                            <Label htmlFor="delete_password" className="sr-only">Password</Label>
                            <Input
                                id="delete_password"
                                ref={passwordInput}
                                type="password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder="Password"
                                autoComplete="current-password"
                            />
                            {errors.password ? <p className="text-xs text-destructive">{errors.password}</p> : null}
                        </div>
                        <div className="flex items-center gap-2">
                            <Button type="submit" variant="destructive" size="sm" disabled={processing}>
                                {processing ? 'Deleting…' : 'Confirm delete'}
                            </Button>
                            <Button type="button" variant="ghost" size="sm" onClick={close}>
                                Cancel
                            </Button>
                        </div>
                    </form>
                )}
            </CardContent>
        </Card>
    );
}
