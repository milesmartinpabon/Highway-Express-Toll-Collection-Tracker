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

type Vehicle = {
    id: number;
    vehicle_plate: string;
    rfid_tag_number: string;
    vehicle_class: string;
    rfid_balance: string;
    owner: { full_name: string; email: string | null; phone: string | null };
};
type Fields = {
    owner_name: string;
    owner_email: string;
    owner_phone: string;
    vehicle_plate: string;
    rfid_tag_number: string;
    vehicle_class: string;
    rfid_balance: string;
};

export default function VehicleForm({ vehicle }: { vehicle: Vehicle | null }) {
    const editing = vehicle !== null;
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Vehicles', href: '/vehicles' },
        { title: editing ? 'Edit vehicle' : 'Register vehicle', href: editing ? `/vehicles/${vehicle.id}/edit` : '/vehicles/create' },
    ];
    const form = useForm<Fields>({
        owner_name: vehicle?.owner.full_name ?? '',
        owner_email: vehicle?.owner.email ?? '',
        owner_phone: vehicle?.owner.phone ?? '',
        vehicle_plate: vehicle?.vehicle_plate ?? '',
        rfid_tag_number: vehicle?.rfid_tag_number ?? '',
        vehicle_class: vehicle?.vehicle_class ?? 'Car',
        rfid_balance: vehicle?.rfid_balance ?? '0.00',
    });
    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (editing) {
            form.put(`/vehicles/${vehicle.id}`);
        } else {
            form.post('/vehicles');
        }
    };
    const field = (name: keyof Fields, label: string, type = 'text', required = false) => (
        <div className="space-y-2">
            <Label htmlFor={name}>
                {label}
                {required && <span className="text-rose-700"> *</span>}
            </Label>
            <Input
                id={name}
                type={type}
                required={required}
                step={type === 'number' ? '0.01' : undefined}
                min={type === 'number' ? '0' : undefined}
                value={form.data[name]}
                onChange={(event) => form.setData(name, event.target.value)}
                aria-invalid={Boolean(form.errors[name])}
            />
            {form.errors[name] && <p className="text-sm text-rose-700">{form.errors[name]}</p>}
        </div>
    );

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={editing ? 'Edit vehicle' : 'Register vehicle'} />
            <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 sm:px-8">
                <div>
                    <Link href="/vehicles" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-2 text-sm">
                        <ArrowLeft size={15} /> Vehicles
                    </Link>
                    <p className="mt-5 text-xs font-semibold tracking-[0.16em] text-emerald-700 uppercase">Account registry</p>
                    <h1 className="mt-2 text-3xl font-semibold tracking-tight">{editing ? 'Edit vehicle' : 'Register vehicle'}</h1>
                    <p className="text-muted-foreground mt-1 text-sm">Vehicle identity and RFID account information.</p>
                </div>
                <Card className="rounded-md shadow-none">
                    <CardHeader>
                        <CardTitle className="text-base">Vehicle profile</CardTitle>
                        <CardDescription>Owner, vehicle identity, and RFID account information.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="space-y-8">
                            <section className="space-y-4">
                                <h2 className="text-base font-semibold">Owner details</h2>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {field('owner_name', 'Full name', 'text', true)}
                                    {field('owner_email', 'Email address', 'email')}
                                    {field('owner_phone', 'Phone number', 'tel')}
                                </div>
                            </section>
                            <section className="space-y-4">
                                <h2 className="text-base font-semibold">Vehicle and RFID</h2>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {field('vehicle_plate', 'License plate', 'text', true)}
                                    {field('rfid_tag_number', 'RFID tag code', 'text', true)}
                                    <div className="space-y-2">
                                        <Label htmlFor="vehicle_class">
                                            Vehicle class <span className="text-rose-700">*</span>
                                        </Label>
                                        <Select value={form.data.vehicle_class} onValueChange={(value) => form.setData('vehicle_class', value)}>
                                            <SelectTrigger id="vehicle_class">
                                                <SelectValue placeholder="Choose vehicle class" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Car">Car</SelectItem>
                                                <SelectItem value="Motorcycle">Motorcycle</SelectItem>
                                                <SelectItem value="Bus">Bus</SelectItem>
                                                <SelectItem value="Truck">Truck</SelectItem>
                                                <SelectItem value="Other">Other</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        {form.errors.vehicle_class && <p className="text-sm text-rose-700">{form.errors.vehicle_class}</p>}
                                    </div>
                                    {field('rfid_balance', 'Opening RFID balance (PHP)', 'number', true)}
                                </div>
                            </section>
                            <div className="border-border flex flex-wrap items-center justify-between gap-3 border-t pt-5">
                                <p className="text-muted-foreground text-xs">Plate and RFID codes are saved in uppercase.</p>
                                <div className="flex gap-2">
                                    <Button type="button" variant="outline" asChild>
                                        <Link href="/vehicles">Cancel</Link>
                                    </Button>
                                    <Button disabled={form.processing} className="bg-emerald-700 hover:bg-emerald-800">
                                        <Save size={16} />
                                        {form.processing ? 'Saving…' : editing ? 'Save changes' : 'Register vehicle'}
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
