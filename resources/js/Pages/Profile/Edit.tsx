import { Head, usePage } from '@inertiajs/react';

import DashboardLayout from '@/Layouts/DashboardLayout';
import { SettingsNav } from '@/Pages/Settings/settings-nav';
import { PageProps } from '@/types';

import { DeleteAccountCard } from './Partials/DeleteAccountCard';
import { LanguageCard } from './Partials/LanguageCard';
import { ProfileInfoCard } from './Partials/ProfileInfoCard';
import { UpdatePasswordCard } from './Partials/UpdatePasswordCard';

type ProfileEditProps = {
    mustVerifyEmail: boolean;
    status?: string;
} & Record<string, unknown>;

export default function ProfileEdit() {
    const { props } = usePage<PageProps<ProfileEditProps>>();
    const { mustVerifyEmail, status } = props;

    return (
        <DashboardLayout
            title="Profile"
            description="Manage your account information, password and data."
        >
            <Head title="Profile" />
            <SettingsNav current="profile" />
            <div className="grid gap-4 lg:grid-cols-2">
                <ProfileInfoCard mustVerifyEmail={mustVerifyEmail} status={status} />
                <UpdatePasswordCard />
                <LanguageCard />
                <div className="lg:col-span-2">
                    <DeleteAccountCard />
                </div>
            </div>
        </DashboardLayout>
    );
}
