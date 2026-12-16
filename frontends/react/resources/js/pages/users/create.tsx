import AppLayout from '@/layouts/app-layout';
import { CreateUserForm } from '@/modules/users/create-user-form';

export default function Create() {
    return (
        <AppLayout>
            <CreateUserForm />
        </AppLayout>
    );
}
