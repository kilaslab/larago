<!--
    Cohort retention grid in the Loopo style (accent tints, hairline cells).
    Styled after the Loopo analytics template by Ingot UI (MIT), https://github.com/jubayer910/Loopo
-->
<script lang="ts">
    import { soft, type Cohort } from './chart-kit';

    type Props = { cohorts: Cohort[]; periods: string[]; color?: string };
    let { cohorts, periods, color = 'var(--fu-accent)' }: Props = $props();

    // 100% retention = full accent, 0% = almost white.
    const cell = (v: number) => soft(color, 0.92 - (v / 100) * 0.82);
</script>

<div class="w-full overflow-x-auto">
    <table class="w-full border-separate border-spacing-1 text-[12px]">
        <thead>
            <tr class="text-fu-faint">
                <th class="px-1 text-left font-medium">Cohort</th>
                <th class="px-1 text-right font-medium">Users</th>
                {#each periods as period (period)}
                    <th class="px-1 text-center font-medium">{period}</th>
                {/each}
            </tr>
        </thead>
        <tbody>
            {#each cohorts as cohort (cohort.label)}
                <tr>
                    <td class="px-1 whitespace-nowrap text-fu-body">{cohort.label}</td>
                    <td class="px-1 text-right text-fu-muted tabular-nums">{cohort.size.toLocaleString()}</td>
                    {#each periods as period, i (period)}
                        {@const v = cohort.values[i]}
                        <td class="h-8 min-w-11 rounded-fu-xs text-center tabular-nums">
                            {#if v !== undefined}
                                <span
                                    class="flex h-8 items-center justify-center rounded-fu-xs {v >= 55
                                        ? 'text-fu-accent-ink'
                                        : 'text-fu-body'}"
                                    style:background={cell(v)}
                                >
                                    {v}%
                                </span>
                            {:else}
                                <span class="flex h-8 items-center justify-center rounded-fu-xs bg-fu-sunken"></span>
                            {/if}
                        </td>
                    {/each}
                </tr>
            {/each}
        </tbody>
    </table>
</div>
