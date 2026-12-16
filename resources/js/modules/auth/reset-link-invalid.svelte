<script lang="ts">
    import { Link } from '@inertiajs/svelte';

    import { buttonVariants } from '@/components/ui/button';
    import { cn } from '@/lib/utils';
</script>

<div class="flex flex-col gap-4 text-center">
    <p class="text-sm text-muted-foreground">Please request a new password reset link to continue.</p>
    <Link href="/forgot-password" class={cn(buttonVariants(), 'w-full')}>Request new reset link</Link>
</div>
