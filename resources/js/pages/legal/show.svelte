<script lang="ts">
    import LegalDocument from '@/modules/legal/legal-document.svelte';

    let { document }: { document: string } = $props();
</script>

<LegalDocument html={document} />
