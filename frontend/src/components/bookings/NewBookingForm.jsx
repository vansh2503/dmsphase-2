import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { bookingService } from '../../services/bookingService';
import { customerService } from '../../services/customerService';
import { vehicleService } from '../../services/vehicleService';
import { BookingSchema } from '../../utils/schemas';
import { useFormToast } from '../../hooks/useFormToast';
import { getErrorMessage } from '../../utils/errorHandler';
import FormLoadingOverlay from '../ui/FormLoadingOverlay';
import FormToast from '../ui/FormToast';
import SearchableSelect from '../ui/SearchableSelect';
import FormField from '../FormField';

const NewBookingForm = ({ onSuccess, onCancel }) => {
  const { toast, showSuccess, showError, clearToast } = useFormToast();
  const queryClient = useQueryClient();

  const { register, handleSubmit, formState: { errors }, setValue, watch } = useForm({
    resolver: zodResolver(BookingSchema),
    defaultValues: { bookingAmount: '', expectedDeliveryDate: '', customerId: '', vehicleId: '' }
  });

  const selectedCustomerId = watch('customerId');
  const selectedVehicleId = watch('vehicleId');

  const mutation = useMutation({
    mutationFn: bookingService.createBooking,
    onSuccess: () => {
      showSuccess('Booking created successfully');
      setTimeout(onSuccess, 1200);
    },
    onError: (error) => showError(getErrorMessage(error)),
  });

  const onSubmit = (data) => {
    clearToast();
    if (!data.customerId) { showError('Please select a customer'); return; }
    if (!data.vehicleId)  { showError('Please select a vehicle');  return; }
    mutation.mutate({
      customerId: Number(data.customerId),
      vehicleId: Number(data.vehicleId),
      variantId: Number(data.variantId),
      dealershipId: 1,
      salesExecutiveId: 1,
      bookingAmount: Number(data.bookingAmount),
      totalAmount: Number(data.totalAmount || data.bookingAmount * 10), // Provide totalAmount fallback
      bookingDate: new Date().toISOString().split('T')[0], // Current date
      expectedDeliveryDate: data.expectedDeliveryDate,
      paymentMode: "Bank Transfer", // Default payment mode
    });
  };



  return (
    <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <FormLoadingOverlay isLoading={mutation.isPending} message="Creating booking..." />
      <FormToast toast={toast} onClose={clearToast} />

      {/* Customer Search */}
      <SearchableSelect
        label="Customer"
        required
        queryKey="customers-search"
        queryFn={(search) => customerService.getAllCustomers(search)}
        onSelect={(customer) => {
          setValue('customerId', customer ? (customer.customerId || customer.id) : '');
        }}
        renderItem={(c) => (
          <>
            <p className="result-primary">{c.fullName}</p>
            <p className="result-secondary">{c.phone}{c.email ? ` · ${c.email}` : ''}</p>
          </>
        )}
        renderSelected={(c) => `${c.fullName || c.name} — ${c.phone}`}
        placeholder="Search by name, phone or email..."
        error={!selectedCustomerId && errors.customerId?.message}
      />

      {/* Vehicle Search */}
      <SearchableSelect
        label="Vehicle"
        required
        queryKey="vehicles-search"
        queryFn={(search) => vehicleService.getAllVehicles({ search, status: 'IN_SHOWROOM', excludeBooked: true })}
        onSelect={(vehicle) => {
          setValue('vehicleId', vehicle ? vehicle.id : '');
          if (vehicle) {
            setValue('bookingAmount', Math.round(vehicle.price * 0.1));
            setValue('variantId', vehicle.variantId);
            setValue('totalAmount', vehicle.price);
          }
        }}
        renderItem={(v) => (
          <>
            <p className="result-primary">{v.model} — {v.variant}</p>
            <p className="result-secondary">{v.color} · {v.fuelType} · ₹{v.price?.toLocaleString('en-IN')}</p>
          </>
        )}
        renderSelected={(v) => `${v.model} — ${v.variant} (₹${v.price?.toLocaleString('en-IN')})`}
        placeholder="Search by model, variant or color..."
        error={!selectedVehicleId && errors.vehicleId?.message}
      />

      {/* Booking Amount + Delivery Date */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
        <FormField
          label="Booking Amount (₹)"
          name="bookingAmount"
          type="number"
          required
          register={register}
          error={errors.bookingAmount?.message}
          placeholder="e.g. 50000"
        />
        <FormField
          label="Expected Delivery Date"
          name="expectedDeliveryDate"
          type="date"
          required
          register={register}
          error={errors.expectedDeliveryDate?.message}
          min={new Date().toISOString().split('T')[0]}
        />
      </div>

      <div className="form-actions">
        <button type="button" onClick={onCancel} className="btn-cancel">Cancel</button>
        <button type="submit" disabled={mutation.isPending} className="btn-submit">
          {mutation.isPending && <span className="spinner spinner-sm" />}
          {mutation.isPending ? 'Creating...' : 'Create Booking'}
        </button>
      </div>
    </form>
  );
};

export default NewBookingForm;
