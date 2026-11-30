import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../../supabase';
import { Plus, UserSquare2, Banknote, Search, PhoneCall, MessageSquare, Briefcase } from 'lucide-react';
import DataCard from '../../DataCard';
import ModalWrapper from '../../ModalWrapper';
import FormActions from '../../FormActions';
import PaymentDialog from '../../PaymentDialog';
import { generateId, peekNextId } from '../../../utils/sequenceManager';
import { logTransaction } from '../../../utils/transactionLogger';
import { cardStyle, inputStyle, labelStyle, gridStyle3 } from '../../../styles/formStyles';
import toast from 'react-hot-toast';

export const EmployeeModule = ({ employees = [], setModalConfig, onRefresh }) => {
  const [selectedEmpForSalary, setSelectedEmpForSalary] = useState(null);
  const [isPayingSalary, setIsPayingSalary] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Summary Metrics
  const metrics = useMemo(() => {
    let totalPayroll = 0;
    let totalPendingBalance = 0;

    employees.forEach(e => {
      const salary = Number(e.salary || 0);
      const bal = Number(e.employees_balance || 0);
      totalPayroll += salary;
      totalPendingBalance += Math.max(0, bal);
    });

    return { totalPayroll, totalPendingBalance, totalStaff: employees.length };
  }, [employees]);

  // Filtered Employees
  const filteredEmployees = useMemo(() => {
    return employees.filter(e => {
      const name = (e.employee_name || e.employees_name || '').toLowerCase();
      const role = (e.role || '').toLowerCase();
      const phone = (e.phone_no || e.phone || '').toLowerCase();
      const empId = (e.employee_id || '').toLowerCase();

      return name.includes(searchTerm.toLowerCase()) ||
             role.includes(searchTerm.toLowerCase()) ||
             phone.includes(searchTerm.toLowerCase()) ||
             empId.includes(searchTerm.toLowerCase());
    });
  }, [employees, searchTerm]);

  const handleWhatsAppChat = (phone, empName) => {
    if (!phone) {
      toast.error("No phone number available");
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    const text = `Namaste ${empName || 'Team Member'} ji 🙏\nAaditya Industries Office update / attendance check.\nDhanyawad! 😊`;
    window.open(`https://wa.me/91${cleanPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handlePaySalaryConfirm = async ({ amount, paymentMethod, paymentDate }) => {
    if (!selectedEmpForSalary) return;
    setIsPayingSalary(true);
    try {
      const emp = selectedEmpForSalary;
      const desc = `Salary Payment - ${emp.employee_name || emp.employees_name}`;
      
      const success = await logTransaction(
        'Expense',
        amount,
        desc,
        paymentMethod,
        emp.employee_id,
        'employees',
        paymentDate
      );

      if (success) {
        const newBalance = Number(emp.employees_balance || 0) - amount;
        await supabase
          .from('employees')
          .update({ employees_balance: newBalance })
          .eq('employee_id', emp.employee_id);

        toast.success(`Salary payment of ₹${amount} recorded for ${emp.employee_name || emp.employees_name}!`);
        setSelectedEmpForSalary(null);
        if (onRefresh) onRefresh();
      } else {
        toast.error("Failed to log salary transaction.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Salary payment failed: " + (err.message || ''));
    } finally {
      setIsPayingSalary(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      
      {/* Header & Action Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', margin: 0, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <UserSquare2 size={22} color="#f97316" /> Staff & Employee Payroll Directory
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.825rem', margin: '0.2rem 0 0 0' }}>
            Manage staff profiles, designations, monthly salaries, and salary disbursement logs.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => setModalConfig({ isOpen: true, type: 'employee' })}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', background: '#f97316', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '0.85rem', boxShadow: '0 2px 6px rgba(249,115,22,0.2)' }}
          >
            <Plus size={16} /> Add Employee
          </button>
        </div>
      </div>

      {/* Directory Summary Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
        <div style={{ backgroundColor: 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Staff Members</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: '#0f172a' }}>{metrics.totalStaff} Employees</strong>
          <span style={{ fontSize: '0.725rem', color: '#64748b' }}>Active Staff</span>
        </div>

        <div style={{ backgroundColor: 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Monthly Payroll</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: '#f97316' }}>
            ₹{metrics.totalPayroll.toLocaleString('en-IN')} / month
          </strong>
          <span style={{ fontSize: '0.725rem', color: '#f97316', fontWeight: 600 }}>Base Salaries</span>
        </div>

        <div style={{ backgroundColor: metrics.totalPendingBalance > 0 ? '#fef2f2' : 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: `1px solid ${metrics.totalPendingBalance > 0 ? '#fecaca' : '#e2e8f0'}` }}>
          <span style={{ fontSize: '0.75rem', color: metrics.totalPendingBalance > 0 ? '#991b1b' : '#64748b', fontWeight: 600 }}>Pending Salary Dues</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: metrics.totalPendingBalance > 0 ? '#dc2626' : '#10b981' }}>
            ₹{metrics.totalPendingBalance.toLocaleString('en-IN')}
          </strong>
          <span style={{ fontSize: '0.725rem', color: '#dc2626', fontWeight: 600 }}>Salary Payable</span>
        </div>
      </div>

      {/* Search Bar */}
      <div style={{ ...cardStyle, padding: '0.85rem 1rem' }}>
        <div style={{ position: 'relative', width: '100%' }}>
          <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
          <input 
            type="text" 
            placeholder="Search employee by name, role, phone, or ID..." 
            style={{ ...inputStyle, paddingLeft: '2.25rem', marginBottom: 0 }} 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      
      {/* Employees Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1rem' }}>
        {filteredEmployees.map((e, idx) => {
          const empName = e.employee_name || e.employees_name || 'Staff Member';
          const phone = e.phone_no || e.phone || '';
          const balance = Number(e.employees_balance || 0);

          return (
            <div
              key={e.employee_id || idx}
              style={{
                backgroundColor: 'white',
                padding: '1.1rem',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.85rem'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.4rem' }}>
                  <div style={{ flex: 1, paddingRight: '0.5rem' }}>
                    <span style={{ fontSize: '0.675rem', fontWeight: 700, color: '#ea580c', backgroundColor: '#ffedd5', padding: '1px 6px', borderRadius: '4px', display: 'inline-block', marginBottom: '0.2rem' }}>
                      {e.employee_id || 'EMP'}
                    </span>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>{empName}</h3>
                  </div>
                  <button
                    onClick={() => setModalConfig({ isOpen: true, type: 'employee', editData: e })}
                    style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '0.3rem 0.65rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', color: '#475569' }}
                  >
                    Edit
                  </button>
                </div>

                <p style={{ margin: '0 0 0.4rem 0', fontSize: '0.825rem', color: '#475569', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Briefcase size={13} color="#f97316" /> Role: {e.role || 'General Staff'}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.78rem', color: '#64748b' }}>
                  {phone && <div>📞 Phone: <strong>{phone}</strong></div>}
                  <div>💰 Monthly Base Salary: <strong>₹{Number(e.salary || 0).toLocaleString('en-IN')}</strong></div>
                  {e.hire_date && <div>📅 Hire Date: {(e.hire_date || '').split('T')[0]}</div>}
                </div>
              </div>

              {/* Salary Balance & Action Footer */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.65rem', borderTop: '1px solid #f1f5f9', flexWrap: 'wrap', gap: '0.4rem' }}>
                <div>
                  <span style={{ fontSize: '0.7rem', color: '#64748b', display: 'block' }}>Salary Balance:</span>
                  <strong style={{ fontSize: '1.05rem', color: balance > 0 ? '#dc2626' : '#10b981' }}>
                    ₹{balance.toLocaleString('en-IN')}
                  </strong>
                </div>

                <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                  {phone && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleWhatsAppChat(phone, empName)}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '34px', height: '34px', backgroundColor: '#ecfdf5', color: '#10b981', border: '1px solid #a7f3d0', borderRadius: '8px', cursor: 'pointer' }}
                        title="Chat on WhatsApp"
                      >
                        <MessageSquare size={16} />
                      </button>
                      <a
                        href={`tel:${phone}`}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.4rem 0.65rem', backgroundColor: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '8px', textDecoration: 'none', fontWeight: 700, fontSize: '0.775rem' }}
                      >
                        <PhoneCall size={13} /> Call
                      </a>
                    </>
                  )}
                  <button 
                    onClick={() => setSelectedEmpForSalary(e)} 
                    style={{ background: '#f97316', border: 'none', borderRadius: '8px', padding: '0.45rem 0.8rem', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.775rem', fontWeight: 700, boxShadow: '0 2px 4px rgba(249,115,22,0.2)' }}
                  >
                    <Banknote size={14}/> Pay Salary
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredEmployees.length === 0 && (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', border: '1px dashed #cbd5e1', borderRadius: '10px', backgroundColor: 'white' }}>
          No employees found matching your criteria.
        </div>
      )}

      {/* Modern Salary Payment Dialog */}
      {selectedEmpForSalary && (
        <PaymentDialog
          isOpen={!!selectedEmpForSalary}
          onClose={() => setSelectedEmpForSalary(null)}
          title={`Pay Salary — ${selectedEmpForSalary.employee_name || selectedEmpForSalary.employees_name}`}
          invoiceId={selectedEmpForSalary.employee_id}
          partyName={selectedEmpForSalary.employee_name || selectedEmpForSalary.employees_name}
          dueAmount={Number(selectedEmpForSalary.employees_balance || selectedEmpForSalary.salary || 0)}
          onConfirm={handlePaySalaryConfirm}
          isLoading={isPayingSalary}
        />
      )}
    </div>
  );
};

export const EmployeeModal = ({ onClose, editData, onSuccess }) => {
  const [formData, setFormData] = useState(editData || { 
    employees_name: '', 
    phone: '', 
    email: '', 
    role: '', 
    department: '',
    salary: 0,
    employees_balance: 0,
    address: '',
    hire_date: '',
    aadhar_card: '',
    pan_no: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [employeeIdPreview, setEmployeeIdPreview] = useState('AIND/EMP/...');

  useEffect(() => {
    if (editData) {
      setEmployeeIdPreview(editData.employee_id);
    } else {
      peekNextId('EMP_ID', 'AIND/EMP/').then(setEmployeeIdPreview);
    }
  }, [editData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    const employeeData = { ...formData };
    delete employeeData.department; // Not in DB schema
    if (!employeeData.hire_date) delete employeeData.hire_date;

    try {
      if (editData) {
        const { error } = await supabase.from('employees').update(employeeData).eq('employee_id', editData.employee_id);
        if (error) throw error;
        toast.success("Employee updated successfully!");
      } else {
        const employeeId = await generateId('EMP_ID', 'AIND/EMP/');
        employeeData.employee_id = employeeId;
        
        const { error } = await supabase.from('employees').insert([employeeData]);
        if (error) throw error;
        toast.success("Employee added successfully!");
      }
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) { 
      console.error(err); 
      toast.error(`Failed to ${editData ? 'update' : 'add'} employee: ` + (err.message || '')); 
    } finally { 
      setIsSubmitting(false); 
    }
  };

  return (
    <ModalWrapper title={editData ? '✏️ Edit Staff Details' : '✨ Add New Employee'} onClose={onClose} maxWidth="850px">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={gridStyle3}>
          <div>
            <label style={labelStyle}>Employee ID (Auto):</label>
            <input type="text" style={{ ...inputStyle, backgroundColor: '#f8fafc', color: '#64748b', fontWeight: 700 }} value={employeeIdPreview} disabled />
          </div>
          <div>
            <label style={labelStyle}>Employee Name *:</label>
            <input
              type="text"
              style={inputStyle}
              required
              placeholder="e.g. Ram Kumar"
              value={formData.employees_name || formData.employee_name || ''}
              onChange={e => setFormData({ ...formData, employees_name: e.target.value, employee_name: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>Phone No *:</label>
            <input
              type="text"
              style={inputStyle}
              required
              placeholder="10-digit mobile"
              value={formData.phone || formData.phone_no || ''}
              onChange={e => setFormData({ ...formData, phone: e.target.value, phone_no: e.target.value })}
            />
          </div>
        </div>

        <div style={gridStyle3}>
          <div>
            <label style={labelStyle}>Email ID:</label>
            <input
              type="email"
              style={inputStyle}
              placeholder="employee@aadityaindustries.com"
              value={formData.email || ''}
              onChange={e => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>Designation (Role):</label>
            <input
              type="text"
              style={inputStyle}
              placeholder="e.g. CNC Cutting Operator / Worker"
              value={formData.role || ''}
              onChange={e => setFormData({ ...formData, role: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>Hire Date:</label>
            <input
              type="date"
              style={inputStyle}
              value={formData.hire_date || ''}
              onChange={e => setFormData({ ...formData, hire_date: e.target.value })}
            />
          </div>
        </div>
        
        <div style={gridStyle3}>
          <div>
            <label style={labelStyle}>Aadhar Card No:</label>
            <input
              type="text"
              style={inputStyle}
              placeholder="12-digit Aadhar"
              value={formData.aadhar_card || ''}
              onChange={e => setFormData({ ...formData, aadhar_card: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>PAN Card No:</label>
            <input
              type="text"
              style={inputStyle}
              placeholder="ABCDE1234F"
              value={formData.pan_no || ''}
              onChange={e => setFormData({ ...formData, pan_no: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>Monthly Base Salary (₹):</label>
            <input
              type="number"
              step="0.01"
              style={{ ...inputStyle, fontWeight: 700, color: '#f97316' }}
              value={formData.salary || 0}
              onChange={e => setFormData({ ...formData, salary: Number(e.target.value) })}
            />
          </div>
        </div>

        <div style={gridStyle3}>
          <div>
            <label style={labelStyle}>Opening / Outstanding Balance (₹):</label>
            <input
              type="number"
              step="0.01"
              style={inputStyle}
              value={formData.employees_balance || 0}
              onChange={e => setFormData({ ...formData, employees_balance: Number(e.target.value) })}
            />
          </div>
          <div style={{ gridColumn: 'span 2' }}>
            <label style={labelStyle}>Residential Address:</label>
            <input
              type="text"
              style={inputStyle}
              placeholder="Full address"
              value={formData.address || ''}
              onChange={e => setFormData({ ...formData, address: e.target.value })}
            />
          </div>
        </div>

        <FormActions
          onClose={onClose}
          isSubmitting={isSubmitting}
          label={editData ? 'Update Employee' : 'Save Employee'}
        />
      </form>
    </ModalWrapper>
  );
};

export default EmployeeModule;
