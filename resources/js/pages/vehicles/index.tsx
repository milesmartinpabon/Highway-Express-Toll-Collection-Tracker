import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Table } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { CarFront, Plus, Wallet } from 'lucide-react';

type Vehicle = {
    id: number;
    vehicle_plate: string;
    rfid_tag_number: string;
    vehicle_class: string;
    rfid_balance: string;
    owner: { full_name: string; email: string | null; phone: string | null };
};

type Pagination = {
    data: Vehicle[];
    links: { url: string | null; label: string; active: boolean }[];
    from: number | null;
    to: number | null;
    total: number;
};
const breadcrumbs: BreadcrumbItem[] = [{ title: 'Vehicles', href: '/vehicles' }];
const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });

export default function VehiclesIndex({ vehicles }: { vehicles: Pagination }) {
    const { flash } = usePage<{ flash?: { success?: string } }>().props;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Vehicles" />
            <main className="space-y-6 px-4 py-6 sm:px-8">
                <div className="border-border flex flex-col justify-between gap-4 border-b pb-5 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-semibold tracking-[0.16em] text-emerald-700 uppercase">Account registry</p>
                        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Vehicles</h1>
                        <p className="text-muted-foreground mt-1 text-sm">Manage owner details, license plates, RFID tags, and account balances.</p>
                    </div>
                    <Button asChild className="bg-emerald-700 hover:bg-emerald-800">
                        <Link href="/vehicles/create">
                            <Plus size={16} /> Register vehicle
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
                        <CardDescription>{vehicles.total.toLocaleString()} registered vehicles</CardDescription>
                        <span className="text-muted-foreground text-sm">
                            {vehicles.from ?? 0}–{vehicles.to ?? 0} shown
                        </span>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <Table className="min-w-[780px] text-left">
                                <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
                                    <tr>
                                        <th className="px-4 py-3 font-medium">Vehicle</th>
                                        <th className="px-4 py-3 font-medium">Registered owner</th>
                                        <th className="px-4 py-3 font-medium">RFID tag</th>
                                        <th className="px-4 py-3 font-medium">Class</th>
                                        <th className="px-4 py-3 text-right font-medium">Balance</th>
                                        <th className="px-4 py-3" />
                                    </tr>
                                </thead>
                                <tbody className="divide-border divide-y">
                                    {vehicles.data.map((vehicle) => (
                                        <tr key={vehicle.id} className="hover:bg-muted/30">
                                            <td className="px-4 py-4">
                                                <span className="font-semibold">{vehicle.vehicle_plate}</span>
                                            </td>
                                            <td className="px-4 py-4">
                                                <div className="font-medium">{vehicle.owner.full_name}</div>
                                                <div className="text-muted-foreground mt-0.5 text-xs">
                                                    {vehicle.owner.email || vehicle.owner.phone || 'Contact not provided'}
                                                </div>
                                            </td>
                                            <td className="px-4 py-4 font-mono text-xs">{vehicle.rfid_tag_number}</td>
                                            <td className="px-4 py-4">
                                                <Badge variant="secondary">{vehicle.vehicle_class}</Badge>
                                            </td>
                                            <td className="px-4 py-4 text-right font-medium">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Wallet size={15} className="text-emerald-700" />
                                                    {currency.format(Number(vehicle.rfid_balance))}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4 text-right">
                                                <Link href={`/vehicles/${vehicle.id}/edit`} className="font-medium text-emerald-800 hover:underline">
                                                    Edit
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                    {vehicles.data.length === 0 && (
                                        <tr>
                                            <td colSpan={6} className="px-4 py-14 text-center">
                                                <CarFront className="text-muted-foreground mx-auto mb-3" size={28} />
                                                <p className="font-medium">No vehicles registered</p>
                                                <p className="text-muted-foreground mt-1 text-sm">Register a vehicle to create its RFID account.</p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
                <nav aria-label="Vehicle pages" className="flex flex-wrap gap-1">
                    {vehicles.links.map((link, index) => (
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
