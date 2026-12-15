<script lang="ts" module>
    import type { BadgeTone, Cohort, DonutSlice, RankedRow } from '@/components/loopo';

    // Demo data. Swap these for props from handlers/dashboard_handler.go when you wire real metrics.
    const weeks = 52;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const channels: DonutSlice[] = [
        { label: 'Direct', value: 4820, color: 'var(--fu-accent)' },
        { label: 'Organic search', value: 3140, color: 'var(--fu-series-2)' },
        { label: 'Referral', value: 1760, color: 'var(--fu-series-3)' },
        { label: 'Social', value: 980, color: 'var(--fu-series-4)' },
    ];

    const countries: RankedRow[] = [
        { label: 'United States', code: 'US', value: 18420 },
        { label: 'Indonesia', code: 'ID', value: 9310 },
        { label: 'Germany', code: 'DE', value: 7860 },
        { label: 'United Kingdom', code: 'GB', value: 5120 },
        { label: 'Canada', code: 'CA', value: 3940 },
    ];

    const cohorts: Cohort[] = [
        { label: 'Jul 2026', size: 1204, values: [100, 62, 48, 41, 37, 34] },
        { label: 'Aug 2026', size: 1388, values: [100, 66, 51, 44, 40] },
        { label: 'Sep 2026', size: 1520, values: [100, 64, 53, 46] },
        { label: 'Oct 2026', size: 1693, values: [100, 69, 55] },
        { label: 'Nov 2026', size: 1841, values: [100, 71] },
        { label: 'Dec 2026', size: 1960, values: [100] },
    ];

    const transactions: {
        id: string;
        customer: string;
        plan: string;
        amount: string;
        status: string;
        tone: BadgeTone;
    }[] = [
        {
            id: 'INV-2041',
            customer: 'Aurora Labs',
            plan: 'Scale',
            amount: '$1,240.00',
            status: 'Paid',
            tone: 'positive',
        },
        { id: 'INV-2040', customer: 'Northwind', plan: 'Pro', amount: '$290.00', status: 'Paid', tone: 'positive' },
        {
            id: 'INV-2039',
            customer: 'Kopi Kenangan',
            plan: 'Pro',
            amount: '$290.00',
            status: 'Pending',
            tone: 'warning',
        },
        {
            id: 'INV-2038',
            customer: 'Bluebird',
            plan: 'Starter',
            amount: '$49.00',
            status: 'Refunded',
            tone: 'neutral',
        },
        {
            id: 'INV-2037',
            customer: 'Helix Health',
            plan: 'Scale',
            amount: '$1,240.00',
            status: 'Failed',
            tone: 'negative',
        },
    ];
</script>

<script lang="ts">
    import { CreditCard, Download, Percent, ShoppingBag, Users } from '@lucide/svelte';

    import {
        CapsuleBars,
        CohortHeatmap,
        Donut,
        KpiCard,
        LineChart,
        RankedList,
        SegmentedControl,
        StatusBadge,
        compact,
        seededSeries,
    } from '@/components/loopo';
    import { Button } from '@/components/ui/button';
    import * as Card from '@/components/ui/card';
    import * as Table from '@/components/ui/table';
    import AppLayout from '@/layouts/AppLayout.svelte';

    let range = $state('12M');

    const revenue = seededSeries(7, weeks, 4200, 120, 900);
    const lastYear = seededSeries(19, weeks, 3900, 70, 700);
    const monthly = [42, 55, 48, 63, 58, 71, 66, 79, 74, 88, 82, 94];
</script>

<AppLayout>
    <div class="flex flex-col gap-6">
        <div class="flex flex-wrap items-end justify-between gap-4">
            <div>
                <h1 class="text-2xl font-medium tracking-[-0.03em] text-fu-ink">Analytics</h1>
                <p class="mt-1 text-sm text-fu-muted">How your product is doing. Demo data, ready to swap for yours.</p>
            </div>
            <div class="flex items-center gap-2">
                <SegmentedControl options={['7D', '30D', '12M']} bind:value={range} label="Date range" />
                <Button variant="outline" size="lg"><Download />Export</Button>
            </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard label="Revenue" value="$482.1k" delta={12.4} icon={CreditCard} />
            <KpiCard label="Active users" value="24,318" delta={8.2} icon={Users} />
            <KpiCard label="Conversion" value="3.42%" delta={-0.6} icon={Percent} />
            <KpiCard label="Avg. order" value="$86.40" delta={4.1} icon={ShoppingBag} />
        </div>

        <div class="grid gap-4 xl:grid-cols-3">
            <Card.Root class="xl:col-span-2">
                <Card.Header>
                    <Card.Title>Revenue</Card.Title>
                    <Card.Description>Weekly, this year against last year</Card.Description>
                </Card.Header>
                <Card.Content>
                    <LineChart
                        data={revenue}
                        compare={lastYear}
                        ticks={['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov']}
                        pointLabel={(i) => `Week ${i + 1}`}
                        title="Weekly revenue"
                        seriesLabel="This year"
                        compareLabel="Last year"
                        event={33}
                        eventLabel="Launch week +$1,015"
                        format={(v) => `$${compact.format(v)}`}
                    />
                </Card.Content>
            </Card.Root>
            <Card.Root>
                <Card.Header>
                    <Card.Title>Traffic sources</Card.Title>
                    <Card.Description>Visits by channel</Card.Description>
                </Card.Header>
                <Card.Content class="flex flex-1 items-center">
                    <Donut data={channels} caption="Total visits" />
                </Card.Content>
            </Card.Root>
        </div>

        <div class="grid gap-4 xl:grid-cols-3">
            <Card.Root class="xl:col-span-2">
                <Card.Header>
                    <Card.Title>Monthly recurring revenue</Card.Title>
                    <Card.Description>Hover a month to focus it</Card.Description>
                </Card.Header>
                <Card.Content>
                    <CapsuleBars data={monthly} labels={months} title="MRR" format={(v) => `$${v}k`} />
                </Card.Content>
            </Card.Root>
            <Card.Root>
                <Card.Header>
                    <Card.Title>Top countries</Card.Title>
                    <Card.Description>Visitors this month</Card.Description>
                </Card.Header>
                <Card.Content>
                    <RankedList rows={countries} title="Country" valueLabel="Visitors" />
                </Card.Content>
            </Card.Root>
        </div>

        <div class="grid gap-4 xl:grid-cols-5">
            <Card.Root class="xl:col-span-3">
                <Card.Header>
                    <Card.Title>Cohort retention</Card.Title>
                    <Card.Description>Share of each signup month still active</Card.Description>
                </Card.Header>
                <Card.Content>
                    <CohortHeatmap {cohorts} periods={['M0', 'M1', 'M2', 'M3', 'M4', 'M5']} />
                </Card.Content>
            </Card.Root>
            <Card.Root class="xl:col-span-2">
                <Card.Header>
                    <Card.Title>Recent transactions</Card.Title>
                    <Card.Description>Latest invoices</Card.Description>
                </Card.Header>
                <Card.Content>
                    <Table.Root>
                        <Table.Header>
                            <Table.Row>
                                <Table.Head>Customer</Table.Head>
                                <Table.Head>Status</Table.Head>
                                <Table.Head class="text-right">Amount</Table.Head>
                            </Table.Row>
                        </Table.Header>
                        <Table.Body>
                            {#each transactions as tx (tx.id)}
                                <Table.Row>
                                    <Table.Cell>
                                        <p class="font-medium text-fu-ink">{tx.customer}</p>
                                        <p class="text-xs text-fu-muted">{tx.id} · {tx.plan}</p>
                                    </Table.Cell>
                                    <Table.Cell><StatusBadge tone={tx.tone}>{tx.status}</StatusBadge></Table.Cell>
                                    <Table.Cell class="text-right font-medium tabular-nums">{tx.amount}</Table.Cell>
                                </Table.Row>
                            {/each}
                        </Table.Body>
                    </Table.Root>
                </Card.Content>
            </Card.Root>
        </div>
    </div>
</AppLayout>
