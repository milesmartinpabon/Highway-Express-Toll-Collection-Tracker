import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';
import type { FormEvent } from 'react';

type Vehicle = { id: number; vehicle_plate: string; rfid_tag_number: string; rfid_balance: string; owner: { full_name: string } };
type Lane = { id: number; lane_number: string; plaza: { name: string } };
type Transaction = {
    id: number;
    external_transaction_id: string | null;
    vehicle_id: number;
    toll_lane_id: number;
    pass_timestamp: string;
    toll_rate_amount: string;
};
type Fields = { external_transaction_id: string; vehicle_id: string; toll_lane_id: string; pass_timestamp: string; toll_rate_amount: string };

function localDateTime(value?: string) {
    if (value) return new Date(value).toISOString().slice(0, 16);
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
}

export default function TollTransactionForm({
    vehicles,
    lanes,
    transaction,
}: {
    vehicles: Vehicle[];
    lanes: Lane[];
    transaction: Transaction | null;
}) {
    const editing = transaction !== null;
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Toll transactions', href: '/toll-transactions' },
        {
            title: editing ? 'Edit transaction' : 'Record toll',
            href: editing ? `/toll-transactions/${transaction.id}/edit` : '/toll-transactions/create',
        },
    ];
    const form = useForm<Fields>({
        external_transaction_id: transaction?.external_transaction_id ?? '',
        vehicle_id: transaction ? String(transaction.vehicle_id) : '',
        toll_lane_id: transaction ? String(transaction.toll_lane_id) : '',
        pass_timestamp: localDateTime(transaction?.pass_timestamp),
        toll_rate_amount: transaction?.toll_rate_amount ?? '',
    });
    const selectedVehicle = vehicles.find((vehicle) => String(vehicle.id) === form.data.vehicle_id);
    const setField = (name: keyof Fields, value: string) => {
        form.setData(name, value);
        form.clearErrors(name);
    };
    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (editing) {
            form.put(`/toll-transactions/${transaction.id}`);
        } else {
            form.post('/toll-transactions');
        }
    };
    const error = (name: keyof Fields) =>
        form.errors[name] && (
            <p id={`${name}-error`} role="status" aria-live="polite" className="text-destructive text-sm">
                {form.errors[name]}
            </p>
        );

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={editing ? 'Edit transaction' : 'Record toll'} />
            <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 sm:px-8">
                <div>
                    <Link href="/toll-transactions" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-2 text-sm">
                        <ArrowLeft size={15} /> Transactions
                    </Link>
                    <p className="mt-5 text-xs font-semibold tracking-[0.16em] text-emerald-700 uppercase">Collection ledger</p>
                    <h1 className="mt-2 text-3xl font-semibold tracking-tight">{editing ? 'Edit transaction' : 'Record toll'}</h1>
                    <p className="text-muted-foreground mt-1 text-sm">Insufficient RFID balance is rejected without recording a charge.</p>
                </div>
                {vehicles.length === 0 || lanes.length === 0 ? (
                    <Alert role="status">
                        <AlertTitle>Setup needed</AlertTitle>
                        <AlertDescription>
                            {vehicles.length === 0 && (
                                <p id="vehicles-setup">
                                    Register a vehicle before recording a crossing.{' '}
                                    <Link className="font-semibold underline" href="/vehicles/create">
                                        Register vehicle
                                    </Link>
                                </p>
                            )}
                            {lanes.length === 0 && (
                                <p id="toll-lanes-setup">
                                    No toll lanes are configured yet. Run the database seeder to load the starter plazas and lanes.
                                </p>
                            )}
                        </AlertDescription>
                    </Alert>
                ) : null}
                {form.errors.vehicle_id && (
                    <Alert variant="destructive">
                        <AlertTitle>Unable to collect toll</AlertTitle>
                        <AlertDescription>{form.errors.vehicle_id}</AlertDescription>
                    </Alert>
                )}
                <Card className="rounded-md shadow-none">
                    <CardHeader>
                        <CardTitle id="crossing-details-title" className="text-base">
                            Crossing details
                        </CardTitle>
                        <CardDescription id="crossing-details-description">
                            Choose an account and lane, then enter the observed toll and timestamp.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={submit}
                            aria-labelledby="crossing-details-title"
                            aria-describedby="crossing-details-description"
                            className="space-y-6"
                        >
                            <div className="space-y-2">
                                <Label htmlFor="vehicle_id">
                                    Vehicle and RFID account{' '}
                                    <span aria-hidden="true" className="text-destructive">
                                        *
                                    </span>
                                </Label>
                                <Select value={form.data.vehicle_id} onValueChange={(value) => setField('vehicle_id', value)}>
                                    <SelectTrigger
                                        id="vehicle_id"
                                        aria-required="true"
                                        aria-invalid={Boolean(form.errors.vehicle_id)}
                                        aria-describedby={
                                            [
                                                form.errors.vehicle_id ? 'vehicle_id-error' : undefined,
                                                selectedVehicle ? 'vehicle-balance' : undefined,
                                                vehicles.length === 0 ? 'vehicles-setup' : undefined,
                                            ]
                                                .filter(Boolean)
                                                .join(' ') || undefined
                                        }
                                        disabled={vehicles.length === 0}
                                    >
                                        <SelectValue placeholder="Select a vehicle" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {vehicles.map((vehicle) => (
                                            <SelectItem key={vehicle.id} value={String(vehicle.id)}>
                                                {vehicle.vehicle_plate} · {vehicle.owner.full_name} · {vehicle.rfid_tag_number}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {selectedVehicle && (
                                    <p id="vehicle-balance" className="text-muted-foreground text-xs">
                                        Current available balance:{' '}
                                        <span className="text-foreground font-semibold">PHP {Number(selectedVehicle.rfid_balance).toFixed(2)}</span>
                                    </p>
                                )}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="toll_lane_id">
                                    Toll plaza and lane{' '}
                                    <span aria-hidden="true" className="text-destructive">
                                        *
                                    </span>
                                </Label>
                                <Select value={form.data.toll_lane_id} onValueChange={(value) => setField('toll_lane_id', value)}>
                                    <SelectTrigger
                                        id="toll_lane_id"
                                        aria-required="true"
                                        aria-invalid={Boolean(form.errors.toll_lane_id)}
                                        aria-describedby={
                                            [
                                                form.errors.toll_lane_id ? 'toll_lane_id-error' : undefined,
                                                lanes.length === 0 ? 'toll-lanes-setup' : undefined,
                                            ]
                                                .filter(Boolean)
                                                .join(' ') || undefined
                                        }
                                        disabled={lanes.length === 0}
                                    >
                                        <SelectValue placeholder="Select a toll lane" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {lanes.map((lane) => (
                                            <SelectItem key={lane.id} value={String(lane.id)}>
                                                {lane.plaza.name} - Lane {lane.lane_number}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {error('toll_lane_id')}
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="toll_rate_amount">
                                        Toll rate (PHP){' '}
                                        <span aria-hidden="true" className="text-destructive">
                                            *
                                        </span>
                                    </Label>
                                    <Input
                                        id="toll_rate_amount"
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        required
                                        aria-invalid={Boolean(form.errors.toll_rate_amount)}
                                        aria-describedby={form.errors.toll_rate_amount ? 'toll_rate_amount-error' : undefined}
                                        value={form.data.toll_rate_amount}
                                        onChange={(event) => setField('toll_rate_amount', event.target.value)}
                                    />
                                    {error('toll_rate_amount')}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="pass_timestamp">
                                        Pass date and time{' '}
                                        <span aria-hidden="true" className="text-destructive">
                                            *
                                        </span>
                                    </Label>
                                    <Input
                                        id="pass_timestamp"
                                        type="datetime-local"
                                        required
                                        aria-invalid={Boolean(form.errors.pass_timestamp)}
                                        aria-describedby={form.errors.pass_timestamp ? 'pass_timestamp-error' : undefined}
                                        value={form.data.pass_timestamp}
                                        onChange={(event) => setField('pass_timestamp', event.target.value)}
                                    />
                                    {error('pass_timestamp')}
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="external_transaction_id">External transaction reference</Label>
                                <Input
                                    id="external_transaction_id"
                                    aria-invalid={Boolean(form.errors.external_transaction_id)}
                                    aria-describedby={form.errors.external_transaction_id ? 'external_transaction_id-error' : undefined}
                                    value={form.data.external_transaction_id}
                                    onChange={(event) => setField('external_transaction_id', event.target.value)}
                                    placeholder="Optional source system ID"
                                />
                                {error('external_transaction_id')}
                            </div>
                            <div className="border-border flex flex-wrap items-center justify-between gap-3 border-t pt-5">
                                <p className="text-muted-foreground max-w-md text-xs">
                                    The account balance is locked and checked during collection. The before/after amounts are saved with the ledger
                                    entry.
                                </p>
                                <div className="flex gap-2">
                                    <Button type="button" variant="outline" asChild>
                                        <Link href="/toll-transactions">Cancel</Link>
                                    </Button>
                                    <Button
                                        disabled={form.processing || vehicles.length === 0 || lanes.length === 0}
                                        className="bg-emerald-700 hover:bg-emerald-800"
                                    >
                                        <Save size={16} />
                                        {form.processing ? 'Saving…' : editing ? 'Save changes' : 'Collect toll'}
                                    </Button>
                                </div>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </main>
        </AppLayout>
    );
}
