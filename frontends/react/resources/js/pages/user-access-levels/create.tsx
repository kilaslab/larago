import AppLayout from '@/layouts/app-layout';
import { CreateAccessLevelForm } from '@/modules/user-access-levels/create-access-level-form';

export default function Create() {
    return (
        <AppLayout>
            <CreateAccessLevelForm />
        </AppLayout>
    );
}
