'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CircleAlert } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '@/lib/api/errors';
import { applyServerErrors } from '@/lib/forms';
import { PAYMENT_METHODS, calendarDate, phoneSchema, toMinorUnits } from '@/shared';

import { DEMO_PAYMENT_METHODS } from '../_lib/demo-data';

// Real forms import their schema from '@/shared' (the same one the backend validates with).
const schema = z.object({
  fullName: z.string().trim().min(2, 'Enter the member’s full name so staff can find them.'),
  phone: phoneSchema,
  plan: z.string().min(1, 'Choose a plan'),
  amount: z
    .string()
    .trim()
    .min(1, 'Enter the amount paid')
    .refine((v) => toMinorUnits(v, 'RWF') !== null, 'Enter a whole amount, e.g. 30,000'),
  method: z.enum(PAYMENT_METHODS),
  startDate: calendarDate,
  notes: z.string().max(500).optional(),
  sendReceipt: z.boolean(),
  simulateDuplicate: z.boolean(),
});

type FormIn = z.input<typeof schema>;
type FormOut = z.output<typeof schema>;

export function MemberForm() {
  const form = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: '',
      phone: '',
      plan: '',
      amount: '',
      method: 'MTN_MOMO',
      startDate: '2026-11-11',
      notes: '',
      sendReceipt: true,
      simulateDuplicate: false,
    },
  });
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = form;

  const onSubmit = handleSubmit(async (values) => {
    await new Promise((r) => setTimeout(r, 900)); // pretend POST /api/members
    if (values.simulateDuplicate) {
      // What the backend returns for a duplicate phone; applyServerErrors maps it onto the field.
      applyServerErrors(
        new ApiError({
          status: 409,
          code: 'DUPLICATE_PHONE',
          message: 'A member with this phone already exists',
          fieldErrors: {
            phone: 'Already used by Eric Niyonzima (GD-00225). Shared family phone? Tick to continue.',
          },
        }),
        setError,
      );
      return;
    }
    toast.success('Member added', {
      description: `${values.fullName} · receipt GD-2611-0042${values.sendReceipt ? ' sent by WhatsApp' : ''}`,
    });
    form.reset();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-2xl bg-card p-5 ring-1 ring-foreground/8 sm:p-6">
      <FieldGroup>
        <FieldSet>
          <FieldLegend>New member</FieldLegend>
          <FieldDescription>
            Fields marked * are required. Everything else can be added later.
          </FieldDescription>
          <FieldGroup className="grid gap-5 sm:grid-cols-2">
            <Field data-invalid={!!errors.fullName} className="sm:col-span-2">
              <FieldLabel htmlFor="fullName">Full name *</FieldLabel>
              <Input
                id="fullName"
                autoComplete="name"
                aria-invalid={!!errors.fullName}
                {...register('fullName')}
              />
              <FieldError errors={[errors.fullName]} />
            </Field>

            <Field data-invalid={!!errors.phone}>
              <FieldLabel htmlFor="phone">Phone number *</FieldLabel>
              <InputGroup>
                <InputGroupAddon>
                  <InputGroupText className="font-semibold text-foreground">🇷🇼 +250</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  placeholder="788 412 903"
                  aria-invalid={!!errors.phone}
                  {...register('phone')}
                />
              </InputGroup>
              <FieldError errors={[errors.phone]} />
            </Field>

            <Field data-invalid={!!errors.plan}>
              <FieldLabel htmlFor="plan">Plan *</FieldLabel>
              <Controller
                control={control}
                name="plan"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="plan" className="w-full" aria-invalid={!!errors.plan}>
                      <SelectValue placeholder="Choose a plan" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly Standard · RWF 30,000</SelectItem>
                      <SelectItem value="quarterly">Quarterly Standard · RWF 80,000</SelectItem>
                      <SelectItem value="student">Student Monthly · RWF 20,000</SelectItem>
                      <SelectItem value="annual">Annual Premium · RWF 300,000</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError errors={[errors.plan]} />
            </Field>

            <Field data-invalid={!!errors.amount}>
              <FieldLabel htmlFor="amount">Amount paid *</FieldLabel>
              <InputGroup>
                <InputGroupAddon>
                  <InputGroupText className="font-semibold text-link">RWF</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="amount"
                  inputMode="numeric"
                  placeholder="30,000"
                  className="font-semibold tabular-nums"
                  aria-invalid={!!errors.amount}
                  {...register('amount')}
                />
              </InputGroup>
              <FieldError errors={[errors.amount]} />
            </Field>

            <Field data-invalid={!!errors.startDate}>
              <FieldLabel htmlFor="startDate">Starts on *</FieldLabel>
              <Input
                id="startDate"
                type="date"
                aria-invalid={!!errors.startDate}
                {...register('startDate')}
              />
              <FieldError errors={[errors.startDate]} />
            </Field>
          </FieldGroup>
        </FieldSet>

        <FieldSet>
          <FieldLegend variant="label">Payment method</FieldLegend>
          <Controller
            control={control}
            name="method"
            render={({ field }) => (
              <RadioGroup
                value={field.value}
                onValueChange={field.onChange}
                className="grid grid-cols-2 gap-3 lg:grid-cols-4"
              >
                {DEMO_PAYMENT_METHODS.map((m) => (
                  <FieldLabel key={m.value} htmlFor={`method-${m.value}`}>
                    <Field orientation="horizontal">
                      <FieldContent>
                        <FieldTitle>{m.label}</FieldTitle>
                        <FieldDescription className="text-caption">{m.hint}</FieldDescription>
                      </FieldContent>
                      <RadioGroupItem value={m.value} id={`method-${m.value}`} />
                    </Field>
                  </FieldLabel>
                ))}
              </RadioGroup>
            )}
          />
        </FieldSet>

        <Field>
          <FieldLabel htmlFor="notes">Notes</FieldLabel>
          <Textarea id="notes" placeholder="Injuries, goals, who referred them…" {...register('notes')} />
        </Field>

        <Controller
          control={control}
          name="sendReceipt"
          render={({ field }) => (
            <Field orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor="sendReceipt">Send receipt by WhatsApp</FieldLabel>
                <FieldDescription>Only if the member agreed to receive messages.</FieldDescription>
              </FieldContent>
              <Switch id="sendReceipt" checked={field.value} onCheckedChange={field.onChange} />
            </Field>
          )}
        />

        <Controller
          control={control}
          name="simulateDuplicate"
          render={({ field }) => (
            <Field orientation="horizontal" className="rounded-xl border border-dashed p-3">
              <Checkbox
                id="simulateDuplicate"
                checked={field.value}
                onCheckedChange={(v) => field.onChange(v === true)}
              />
              <FieldContent>
                <FieldLabel htmlFor="simulateDuplicate">Demo: answer with a server error</FieldLabel>
                <FieldDescription>Shows how backend field errors land on the right input.</FieldDescription>
              </FieldContent>
            </Field>
          )}
        />

        {errors.root?.server ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Couldn’t save</AlertTitle>
            <AlertDescription>{errors.root.server.message}</AlertDescription>
          </Alert>
        ) : null}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={() => form.reset()}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Add member
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
