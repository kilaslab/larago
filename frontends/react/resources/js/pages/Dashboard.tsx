import { CreditCard, Download, Percent, ShoppingBag, Users } from 'lucide-react';
import { useState } from 'react';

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
    type BadgeTone,
    type Cohort,
    type DonutSlice,
    type RankedRow,
} from '@/components/loopo';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/AppLayout';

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

const revenue = seededSeries(7, weeks, 4200, 120, 900);
const lastYear = seededSeries(19, weeks, 3900, 70, 700);
const monthly = [42, 55, 48, 63, 58, 71, 66, 79, 74, 88, 82, 94];

const rangeOptions = ['7D', '30D', '12M'];
const revenueTicks = ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov'];
const cohortPeriods = ['M0', 'M1', 'M2', 'M3', 'M4', 'M5'];

export default function Dashboard() {
    const [range, setRange] = useState('12M');

    return (
        <AppLayout>
            <div className="flex flex-col gap-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-medium tracking-[-0.03em] text-fu-ink">Analytics</h1>
                        <p className="mt-1 text-sm text-fu-muted">
                            How your product is doing. Demo data, ready to swap for yours.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <SegmentedControl
                            options={rangeOptions}
                            value={range}
                            onValueChange={setRange}
                            label="Date range"
                        />
                        <Button variant="outline" size="lg">
                            <Download />
                            Export
                        </Button>
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <KpiCard label="Revenue" value="$482.1k" delta={12.4} icon={CreditCard} />
                    <KpiCard label="Active users" value="24,318" delta={8.2} icon={Users} />
                    <KpiCard label="Conversion" value="3.42%" delta={-0.6} icon={Percent} />
                    <KpiCard label="Avg. order" value="$86.40" delta={4.1} icon={ShoppingBag} />
                </div>

                <div className="grid gap-4 xl:grid-cols-3">
                    <Card className="xl:col-span-2">
                        <CardHeader>
                            <CardTitle>Revenue</CardTitle>
                            <CardDescription>Weekly, this year against last year</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <LineChart
                                data={revenue}
                                compare={lastYear}
                                ticks={revenueTicks}
                                pointLabel={(i) => `Week ${i + 1}`}
                                title="Weekly revenue"
                                seriesLabel="This year"
                                compareLabel="Last year"
                                event={33}
                                eventLabel="Launch week +$1,015"
                                format={(v) => `$${compact.format(v)}`}
                            />
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>Traffic sources</CardTitle>
                            <CardDescription>Visits by channel</CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-1 items-center">
                            <Donut data={channels} caption="Total visits" />
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-4 xl:grid-cols-3">
                    <Card className="xl:col-span-2">
                        <CardHeader>
                            <CardTitle>Monthly recurring revenue</CardTitle>
                            <CardDescription>Hover a month to focus it</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <CapsuleBars data={monthly} labels={months} title="MRR" format={(v) => `$${v}k`} />
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>Top countries</CardTitle>
                            <CardDescription>Visitors this month</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <RankedList rows={countries} title="Country" valueLabel="Visitors" />
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-4 xl:grid-cols-5">
                    <Card className="xl:col-span-3">
                        <CardHeader>
                            <CardTitle>Cohort retention</CardTitle>
                            <CardDescription>Share of each signup month still active</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <CohortHeatmap cohorts={cohorts} periods={cohortPeriods} />
                        </CardContent>
                    </Card>
                    <Card className="xl:col-span-2">
                        <CardHeader>
                            <CardTitle>Recent transactions</CardTitle>
                            <CardDescription>Latest invoices</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Customer</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Amount</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {transactions.map((tx) => (
                                        <TableRow key={tx.id}>
                                            <TableCell>
                                                <p className="font-medium text-fu-ink">{tx.customer}</p>
                                                <p className="text-xs text-fu-muted">
                                                    {tx.id} · {tx.plan}
                                                </p>
                                            </TableCell>
                                            <TableCell>
                                                <StatusBadge tone={tx.tone}>{tx.status}</StatusBadge>
                                            </TableCell>
                                            <TableCell className="text-right font-medium tabular-nums">
                                                {tx.amount}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
