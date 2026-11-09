import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { ArrowDownRight, ArrowUpRight, CarFront, CircleDollarSign, Plus, ReceiptText, Waypoints } from 'lucide-react';

type TollTransaction = {
    id: number;
    pass_timestamp: string;
    toll_rate_amount: string;
    vehicle: { vehicle_plate: string; owner: { full_name: string } };
    lane: { lane_number: string; plaza: { name: string } };
};

type Props = {
    vehicleCount: number;
    transactionCount: number;
    plazaCount: number;
    totalCollected: number | string;
    recentTransactions: TollTransaction[];
};

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Overview', href: '/dashboard' }];
const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });

function Metric({ label, value, note, icon: Icon, tone }: { label: string; value: string; note: string; icon: typeof CarFront; tone: string }) {
    return (
        <Card className="rounded-md shadow-none">
            <CardContent className="flex min-h-32 items-start justify-between p-5">
                <div>
                    <p className="text-muted-foreground text-sm">{label}</p>
                    <p className="text-foreground mt-3 text-3xl font-semibold tracking-tight">{value}</p>
                    <p className="text-muted-foreground mt-2 text-xs">{note}</p>
                </div>
                <span className={`grid size-10 place-items-center rounded-md ${tone}`}>
                    <Icon size={19} />
                </span>
            </CardContent>
        </Card>
    );
}

export default function Dashboard({ vehicleCount, transactionCount, plazaCount, totalCollected, recentTransactions }: Props) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Toll operations" />
            <main className="space-y-8 px-4 py-6 sm:px-8">
                <div className="border-border flex flex-col justify-between gap-4 border-b pb-6 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-semibold tracking-[0.16em] text-emerald-700 uppercase">Highway Express</p>
                        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Toll operations</h1>
                        <p className="text-muted-foreground mt-1 text-sm">A clear view of today’s network activity.</p>
                    </div>
                    <Button asChild className="bg-emerald-700 hover:bg-emerald-800">
                        <Link href="/toll-transactions/create">
                            <Plus />
                            Record toll
                        </Link>
                    </Button>
                </div>

                <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Network summary">
                    <Metric
                        label="Collected to date"
                        value={currency.format(Number(totalCollected))}
                        note="Successful toll charges"
                        icon={CircleDollarSign}
                        tone="bg-emerald-100 text-emerald-800"
                    />
                    <Metric
                        label="Transactions"
                        value={transactionCount.toLocaleString()}
                        note="Recorded crossings"
                        icon={ReceiptText}
                        tone="bg-sky-100 text-sky-800"
                    />
                    <Metric
                        label="Registered vehicles"
                        value={vehicleCount.toLocaleString()}
                        note="Active RFID accounts"
                        icon={CarFront}
                        tone="bg-amber-100 text-amber-800"
                    />
                    <Metric
                        label="Toll plazas"
                        value={plazaCount.toLocaleString()}
                        note="Across the network"
                        icon={Waypoints}
                        tone="bg-rose-100 text-rose-800"
                    />
                </section>

                <Card className="rounded-md shadow-none">
                    <CardHeader className="flex flex-row items-center justify-between gap-4">
                        <div className="space-y-1">
                            <CardTitle className="text-lg">Recent crossings</CardTitle>
                            <CardDescription>Latest tolls recorded across all lanes.</CardDescription>
                        </div>
                        <Button variant="outline" size="sm" asChild>
                            <Link href="/toll-transactions">All transactions</Link>
                        </Button>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <Table className="min-w-[700px]">
                                <TableHeader className="bg-muted/50">
                                    <TableRow>
                                        <TableHead>Vehicle</TableHead>
                                        <TableHead>Plaza / lane</TableHead>
                                        <TableHead>Time</TableHead>
                                        <TableHead className="text-right">Collected</TableHead>
                                        <TableHead className="w-12" />
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {recentTransactions.map((transaction) => (
                                        <TableRow key={transaction.id}>
                                            <TableCell>
                                                <span className="font-semibold">{transaction.vehicle.vehicle_plate}</span>
                                                <span className="text-muted-foreground ml-2">{transaction.vehicle.owner.full_name}</span>
                                            </TableCell>
                                            <TableCell>
                                                {transaction.lane.plaza.name}
                                                <span className="text-muted-foreground"> · Lane {transaction.lane.lane_number}</span>
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">
                                                {new Date(transaction.pass_timestamp).toLocaleString()}
                                            </TableCell>
                                            <TableCell className="text-right font-medium">
                                                {currency.format(Number(transaction.toll_rate_amount))}
                                            </TableCell>
                                            <TableCell className="text-emerald-700">
                                                <ArrowUpRight size={16} />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {recentTransactions.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={5} className="text-muted-foreground h-28 text-center">
                                                No tolls recorded yet. Start by adding a vehicle and recording its first crossing.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
                <div className="flex flex-wrap gap-3">
                    <Link
                        href="/vehicles/create"
                        className="border-border hover:bg-muted inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium"
                    >
                        <CarFront size={16} /> Register vehicle
                    </Link>
                    <Link
                        href="/vehicles"
                        className="border-border hover:bg-muted inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium"
                    >
                        <ArrowDownRight size={16} /> Manage accounts
                    </Link>
                </div>
            </main>
        </AppLayout>
    );
}
