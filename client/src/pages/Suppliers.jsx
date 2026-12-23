// src/pages/Suppliers.jsx
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { supplierApi, purchaseApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import CardSkeleton from '../components/CardSkeleton';
import ErrorNote from '../components/ErrorNote';
import Modal from '../components/Modal';
import { TextField, SelectField, SubmitButton } from '../components/FormField';

export default function Suppliers() {
  const [supplierModal, setSupplierModal] = useState(false);
  const [purchaseModal, setPurchaseModal] = useState(false);
  const { data: suppliers, loading: sLoading, error: sError, reload: reloadSuppliers } = useApi(() => supplierApi.list(), []);
  const { data: purchases, loading: pLoading, error: pError, reload: reloadPurchases } = useApi(() => purchaseApi.list(), []);

  const totalSpend = (suppliers || []).reduce((s, r) => s + Number(r.total_expenditure), 0);

  return (
    <div>
      <PageHeader
        title="Suppliers & Purchases"
        subtitle="Track who supplies the mess and what's being spent."
        action={
          <div className="flex gap-2">
            <button onClick={() => setSupplierModal(true)} className="bg-white shadow-card text-ink-700 text-[13.5px] font-semibold rounded-xl px-4 py-2.5">
              + Supplier
            </button>
            <button onClick={() => setPurchaseModal(true)} className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 transition-colors text-white text-[13.5px] font-semibold rounded-xl px-4 py-2.5">
              <Plus size={16} /> Record Purchase
            </button>
          </div>
        }
      />

      <div className="bg-brand-50 rounded-card p-5 mb-6 flex items-center justify-between">
        <div>
          <p className="text-[12.5px] text-brand-700 font-medium">Total Expenditure (All Time)</p>
          <p className="text-[26px] font-extrabold text-ink-900 mt-1">₹{totalSpend.toLocaleString('en-IN')}</p>
        </div>
      </div>

      <h2 className="text-[15px] font-bold text-ink-900 mb-3">Suppliers</h2>
      {sLoading && <CardSkeleton height={220} />}
      {!sLoading && sError && <ErrorNote message={sError} onRetry={reloadSuppliers} />}
      {!sLoading && !sError && (
        <DataTable
          emptyMessage="No suppliers added yet."
          columns={[
            { key: 'supplier_name', label: 'Supplier' },
            { key: 'total_purchases', label: 'Purchases', align: 'right' },
            { key: 'total_expenditure', label: 'Total Spend', align: 'right', render: (r) => `₹${Number(r.total_expenditure).toLocaleString('en-IN')}` },
            { key: 'last_purchase_date', label: 'Last Purchase', render: (r) => r.last_purchase_date ? new Date(r.last_purchase_date).toLocaleDateString('en-IN') : '—' },
          ]}
          rows={(suppliers || []).map((r) => ({ ...r, id: r.supplier_id }))}
        />
      )}

      <h2 className="text-[15px] font-bold text-ink-900 mt-8 mb-3">Recent Purchases</h2>
      {pLoading && <CardSkeleton height={220} />}
      {!pLoading && pError && <ErrorNote message={pError} onRetry={reloadPurchases} />}
      {!pLoading && !pError && (
        <DataTable
          emptyMessage="No purchases recorded yet."
          columns={[
            { key: 'purchase_date', label: 'Date', render: (r) => new Date(r.purchase_date).toLocaleDateString('en-IN') },
            { key: 'supplier_name', label: 'Supplier' },
            { key: 'item_name', label: 'Item' },
            { key: 'quantity', label: 'Quantity', align: 'right', render: (r) => `${r.quantity} ${r.unit}` },
            { key: 'total_cost', label: 'Cost', align: 'right', render: (r) => `₹${Number(r.total_cost).toLocaleString('en-IN')}` },
          ]}
          rows={(purchases || []).map((r) => ({ ...r, id: r.purchase_id }))}
        />
      )}

      <SupplierModal open={supplierModal} onClose={() => setSupplierModal(false)} onCreated={reloadSuppliers} />
      <PurchaseModal open={purchaseModal} onClose={() => setPurchaseModal(false)} suppliers={suppliers} onCreated={reloadPurchases} />
    </div>
  );
}

function SupplierModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState({ supplier_name: '', contact_person: '', phone: '', email: '', address: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await supplierApi.create(form);
      onCreated();
      onClose();
      setForm({ supplier_name: '', contact_person: '', phone: '', email: '', address: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Add Supplier" open={open} onClose={onClose}>
      {error && <ErrorNote message={error} className="mb-4" />}
      <form onSubmit={submit} className="space-y-4">
        <TextField label="Supplier Name" required value={form.supplier_name} onChange={(e) => setForm((f) => ({ ...f, supplier_name: e.target.value }))} />
        <TextField label="Contact Person" value={form.contact_person} onChange={(e) => setForm((f) => ({ ...f, contact_person: e.target.value }))} />
        <TextField label="Phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
        <TextField label="Email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
        <TextField label="Address" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
        <SubmitButton submitting={submitting}>Add Supplier</SubmitButton>
      </form>
    </Modal>
  );
}

function PurchaseModal({ open, onClose, suppliers, onCreated }) {
  const [form, setForm] = useState({ supplier_id: '', item_name: '', quantity: '', unit: 'kg', total_cost: '', purchase_date: new Date().toISOString().slice(0, 10) });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await purchaseApi.record({ ...form, supplier_id: Number(form.supplier_id), quantity: Number(form.quantity), total_cost: Number(form.total_cost) });
      onCreated();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Record Purchase" open={open} onClose={onClose}>
      {error && <ErrorNote message={error} className="mb-4" />}
      <form onSubmit={submit} className="space-y-4">
        <SelectField label="Supplier" required value={form.supplier_id} onChange={(e) => setForm((f) => ({ ...f, supplier_id: e.target.value }))}>
          <option value="">Select a supplier…</option>
          {(suppliers || []).map((s) => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}
        </SelectField>
        <TextField label="Item Name" required value={form.item_name} onChange={(e) => setForm((f) => ({ ...f, item_name: e.target.value }))} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Quantity" type="number" step="0.1" min="0" required value={form.quantity} onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))} />
          <TextField label="Unit" required value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))} />
        </div>
        <TextField label="Total Cost (₹)" type="number" step="0.01" min="0" required value={form.total_cost} onChange={(e) => setForm((f) => ({ ...f, total_cost: e.target.value }))} />
        <TextField label="Purchase Date" type="date" required value={form.purchase_date} onChange={(e) => setForm((f) => ({ ...f, purchase_date: e.target.value }))} />
        <SubmitButton submitting={submitting}>Record Purchase</SubmitButton>
      </form>
    </Modal>
  );
}
