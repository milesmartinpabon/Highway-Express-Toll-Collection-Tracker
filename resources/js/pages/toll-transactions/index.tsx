import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Table } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { Plus, ReceiptText } from 'lucide-react';

type Transaction = {
    id: number;
    external_transaction_id: string | null;
    pass_timestamp: string;
    toll_rate_amount: string;
    rfid_balance_before: string;
    rfid_balance_after: string;
    vehicle: { vehicle_plate: string; rfid_tag_number: string; owner: { full_name: string } };
    lane: { lane_number: string; plaza: { name: string } };
};
type Pagination = {
    data: Transaction[];
    links: { url: string | null; label: string; active: boolean }[];
    from: number | null;
    to: number | null;
    total: number;
};
const breadcrumbs: BreadcrumbItem[] = [{ title: 'Toll transactions', href: '/toll-transactions' }];
const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });

export default function TransactionsIndex({ transactions }: { transactions: Pagination }) {
    const { flash } = usePage<{ flash?: { success?: string } }>().props;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Toll transactions" />
            <main className="space-y-6 px-4 py-6 sm:px-8">
                <div className="border-border flex flex-col justify-between gap-4 border-b pb-5 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-semibold tracking-[0.16em] text-emerald-700 uppercase">Collection ledger</p>
                        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Toll transactions</h1>
                        <p className="text-muted-foreground mt-1 text-sm">Each crossing snapshots the RFID balance before and after collection.</p>
                    </div>
                    <Button asChild className="bg-emerald-700 hover:bg-emerald-800">
                        <Link href="/toll-transactions/create">
                            <Plus size={16} /> Record toll
                        </Link>
                    </Button>
                </div>
                {flash?.success && (
                    <Alert className="border-emerald-300 bg-emerald-50 text-emerald-950">
                        <AlertDescription>{flash.success}</AlertDescription>
                    </Alert>
                )}
                <Card className="rounded-md shadow-none">
                    <CardHeader className="flex flex-row items-center justify-between gap-4 py-4">
                        <CardDescription>{transactions.total.toLocaleString()} crossings recorded</CardDescription>
                        <span className="text-muted-foreground text-sm">
                            {transactions.from ?? 0}–{transactions.to ?? 0} shown
                        </span>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <Table className="min-w-[1000px] text-left">
                                <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
                                    <tr>
                                        <th className="px-4 py-3 font-medium">Crossing</th>
                                        <th className="px-4 py-3 font-medium">Vehicle / owner</th>
                                        <th className="px-4 py-3 font-medium">Plaza / lane</th>
                                        <th className="px-4 py-3 text-right font-medium">Before</th>
                                        <th className="px-4 py-3 text-right font-medium">Toll</th>
                                        <th className="px-4 py-3 text-right font-medium">After</th>
                                        <th className="px-4 py-3" />
                                    </tr>
                                </thead>
                                <tbody className="divide-border divide-y">
                                    {transactions.data.map((transaction) => (
                                        <tr key={transaction.id} className="hover:bg-muted/30">
                                            <td className="px-4 py-4">
                                                <div className="font-medium">{new Date(transaction.pass_timestamp).toLocaleString()}</div>
                                                <div className="text-muted-foreground mt-0.5 text-xs">
                                                    {transaction.external_transaction_id || `TX-${String(transaction.id).padStart(6, '0')}`}
                                                </div>
                                            </td>
                                            <td className="px-4 py-4">
                                                <div className="font-semibold">{transaction.vehicle.vehicle_plate}</div>
                                                <div className="text-muted-foreground mt-0.5 text-xs">
                                                    {transaction.vehicle.owner.full_name} · {transaction.vehicle.rfid_tag_number}
                                                </div>
                                            </td>
                                            <td className="px-4 py-4">
                                                {transaction.lane.plaza.name}
                                                <div className="text-muted-foreground mt-0.5 text-xs">Lane {transaction.lane.lane_number}</div>
                                            </td>
                                            <td className="text-muted-foreground px-4 py-4 text-right">
                                                {currency.format(Number(transaction.rfid_balance_before))}
                                            </td>
                                            <td className="px-4 py-4 text-right">
                                                <Badge variant="destructive">−{currency.format(Number(transaction.toll_rate_amount))}</Badge>
                                            </td>
                                            <td className="px-4 py-4 text-right font-medium">
                                                {currency.format(Number(transaction.rfid_balance_after))}
                                            </td>
                                            <td className="px-4 py-4 text-right">
                                                <Link
                                                    href={`/toll-transactions/${transaction.id}/edit`}
                                                    className="font-medium text-emerald-800 hover:underline"
                                                >
                                                    Edit
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                    {transactions.data.length === 0 && (
                                        <tr>
                                            <td colSpan={7} className="px-4 py-14 text-center">
                                                <ReceiptText className="text-muted-foreground mx-auto mb-3" size={28} />
                                                <p className="font-medium">No crossings recorded</p>
                                                <p className="text-muted-foreground mt-1 text-sm">
                                                    Toll transactions will appear here after the first successful collection.
                                                </p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
                <nav aria-label="Transaction pages" className="flex flex-wrap gap-1">
                    {transactions.links.map((link, index) => (
                        <Link
                            key={`${link.label}-${index}`}
                            href={link.url || '#'}
                            preserveScroll
                            className={`rounded px-3 py-2 text-sm ${link.active ? 'bg-emerald-700 text-white' : link.url ? 'hover:bg-muted' : 'text-muted-foreground/50 pointer-events-none'}`}
                        >
                            {link.label.replace('&laquo;', '‹').replace('&raquo;', '›').replace('Previous', 'Back').replace('Next', 'More')}
                        </Link>
                    ))}
                </nav>
            </main>
        </AppLayout>
    );
}
