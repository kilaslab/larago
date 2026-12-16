<script lang="ts">
    import AppLayout from '@/layouts/app-layout.svelte';
    import ApiTokenManager from '@/modules/api-tokens/api-token-manager.svelte';
    import type { ApiToken } from '@/types/user';

    let {
        tokens,
        abilities,
        defaultAbilities,
    }: { tokens: ApiToken[]; abilities: string[]; defaultAbilities: string[] } = $props();
</script>

<AppLayout>
    <ApiTokenManager {tokens} {abilities} {defaultAbilities} />
</AppLayout>
