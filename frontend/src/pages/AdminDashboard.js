import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../lib/api';
import '../styles/AdminDashboard.css';

const CREDIT_TYPES = new Set(['deposit', 'interest', 'bill_payment_refund']);

const formatCurrency = (value = 0) =>
  `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

const formatDate = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleString('en-IN');
};

const getRequestUser = (request) => request.userId || {};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [pendingDeposits, setPendingDeposits] = useState([]);
  const [pendingWithdrawals, setPendingWithdrawals] = useState([]);
  const [activeTab, setActiveTab] = useState('users');
  const [filterType, setFilterType] = useState('all');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [editModal, setEditModal] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '' });
  const [balanceModal, setBalanceModal] = useState(null);
  const [balanceForm, setBalanceForm] = useState({
    type: 'deposit',
    amount: '',
    description: ''
  });
  
  // Interest Management State
  const [interestModal, setInterestModal] = useState(null);
  const [interestForm, setInterestForm] = useState({
    userId: '',
    userName: '',
    balance: 0,
    interestRate: 3.5,
    interestAmount: 0,
    month: new Date().toLocaleString('default', { month: 'long', year: 'numeric' })
  });
  const [calculatingInterest, setCalculatingInterest] = useState(false);
  const [bulkInterestModal, setBulkInterestModal] = useState(false);
  const [bulkInterestRate, setBulkInterestRate] = useState(3.5);
  const [bulkInterestMonth, setBulkInterestMonth] = useState(new Date().toLocaleString('default', { month: 'long', year: 'numeric' }));

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [usersRes, txRes, depositsRes, withdrawalsRes] = await Promise.all([
        API.get('/admin/users'),
        API.get('/admin/transactions'),
        API.get('/admin/deposits/pending'),
        API.get('/admin/withdrawals/pending')
      ]);

      setUsers(usersRes.data);
      setTransactions(txRes.data);
      setPendingDeposits(depositsRes.data);
      setPendingWithdrawals(withdrawalsRes.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || 'null');

    if (!token) {
      navigate('/login');
      return;
    }

    if (user?.role !== 'admin') {
      navigate('/dashboard');
      return;
    }

    loadAdminData();
  }, [loadAdminData, navigate]);

  const showMessage = (text) => {
    setMessage(text);
    setError('');
    setTimeout(() => setMessage(''), 3000);
  };

  const runAction = async (action, successMessage) => {
    try {
      setError('');
      await action();
      showMessage(successMessage);
      await loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Action failed');
    }
  };

  const totalBalance = users.reduce((sum, user) => sum + (user.balance || 0), 0);
  const totalUsers = users.filter((user) => user.role !== 'admin').length;
  const pendingCount = pendingDeposits.length + pendingWithdrawals.length;

  const filteredTransactions = useMemo(() => {
    if (filterType === 'all') return transactions;
    return transactions.filter((tx) => tx.type === filterType);
  }, [filterType, transactions]);

  const openEdit = (user) => {
    setEditModal(user);
    setEditForm({ name: user.name || '', email: user.email || '' });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    await runAction(
      () => API.put(`/admin/users/${editModal._id}`, editForm),
      'User updated successfully'
    );
    setEditModal(null);
  };

  const openBalance = (user) => {
    setBalanceModal(user);
    setBalanceForm({ type: 'deposit', amount: '', description: '' });
  };

  const saveBalance = async (e) => {
    e.preventDefault();
    const amount = Number(balanceForm.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Amount must be greater than 0');
      return;
    }

    await runAction(
      () => API.put(`/admin/users/${balanceModal._id}/balance`, {
        ...balanceForm,
        amount
      }),
      'Balance updated successfully'
    );
    setBalanceModal(null);
  };

  const deleteUser = async (user) => {
    if (!window.confirm(`Delete ${user.name}? This cannot be undone.`)) return;

    await runAction(
      () => API.delete(`/admin/users/${user._id}`),
      'User deleted successfully'
    );
  };

  const rejectDeposit = async (id) => {
    const reason = window.prompt('Reason for rejecting this deposit?');
    if (!reason) return;

    await runAction(
      () => API.put(`/admin/deposits/${id}/reject`, { reason }),
      'Deposit rejected'
    );
  };

  const rejectWithdrawal = async (id) => {
    const reason = window.prompt('Reason for rejecting this withdrawal?');
    if (!reason) return;

    await runAction(
      () => API.put(`/admin/withdrawals/${id}/reject`, { reason }),
      'Withdrawal rejected'
    );
  };

  // Interest Management Functions
  const openInterestModal = (user) => {
    const monthlyInterest = (user.balance * (interestForm.interestRate / 100)) / 12;
    setInterestForm({
      userId: user._id,
      userName: user.name,
      balance: user.balance,
      interestRate: 3.5,
      interestAmount: monthlyInterest,
      month: new Date().toLocaleString('default', { month: 'long', year: 'numeric' })
    });
    setInterestModal(user);
  };

  const calculateInterest = () => {
    const monthlyInterest = (interestForm.balance * (interestForm.interestRate / 100)) / 12;
    setInterestForm(prev => ({
      ...prev,
      interestAmount: monthlyInterest
    }));
  };

  useEffect(() => {
    if (interestModal) {
      calculateInterest();
    }
  }, [interestForm.interestRate, interestForm.balance]);

  const creditInterest = async (e) => {
    e.preventDefault();
    if (interestForm.interestAmount <= 0) {
      setError('Interest amount must be greater than 0');
      return;
    }

    await runAction(
      () => API.post('/admin/interest/credit', {
        userId: interestForm.userId,
        amount: interestForm.interestAmount,
        rate: interestForm.interestRate,
        month: interestForm.month
      }),
      `Interest of ${formatCurrency(interestForm.interestAmount)} credited to ${interestForm.userName}`
    );
    setInterestModal(null);
  };

  const creditBulkInterest = async () => {
    const nonAdminUsers = users.filter(u => u.role !== 'admin' && u.balance > 0);
    
    if (nonAdminUsers.length === 0) {
      setError('No users with balance to credit interest');
      return;
    }

    if (!window.confirm(`Credit ${bulkInterestRate}% interest to ${nonAdminUsers.length} users for ${bulkInterestMonth}?`)) return;

    setCalculatingInterest(true);
    try {
      const response = await API.post('/admin/interest/credit-all', {
        rate: bulkInterestRate,
        month: bulkInterestMonth
      });
      
      showMessage(`Interest credited to ${response.data.creditedCount} users. Total amount: ${formatCurrency(response.data.totalAmount)}`);
      setBulkInterestModal(false);
      await loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to credit bulk interest');
    } finally {
      setCalculatingInterest(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  if (loading) return <div className="loading">Loading admin dashboard...</div>;

  return (
    <div className="admin-root">
      <aside className="admin-sidebar">
        <div className="admin-brand">Aura Bank Admin</div>
        <nav className="admin-nav">
          <button className={`admin-nav-item ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>Users</button>
          <button className={`admin-nav-item ${activeTab === 'transactions' ? 'active' : ''}`} onClick={() => setActiveTab('transactions')}>Transactions</button>
          <button className={`admin-nav-item ${activeTab === 'deposits' ? 'active' : ''}`} onClick={() => setActiveTab('deposits')}>Deposit Requests</button>
          <button className={`admin-nav-item ${activeTab === 'withdrawals' ? 'active' : ''}`} onClick={() => setActiveTab('withdrawals')}>Withdrawal Requests</button>
          <button className={`admin-nav-item ${activeTab === 'interest' ? 'active' : ''}`} onClick={() => setActiveTab('interest')}>Interest Management</button>
        </nav>
        <button className="admin-logout" onClick={logout}>Log Out</button>
      </aside>

      <main className="admin-main">
        <div className="admin-topbar">
          <div>
            <h1 className="admin-page-title">Admin Dashboard</h1>
            <p className="admin-page-sub">Manage users, transactions, approvals, and interest crediting.</p>
          </div>
          <button className="modal-save" onClick={loadAdminData}>Refresh</button>
        </div>

        {message && <div className="admin-action-msg">{message}</div>}
        {error && <div className="admin-action-msg admin-action-error">{error}</div>}

        <section className="admin-stats">
          <div className="admin-stat-card">
            <div className="stat-icon blue">U</div>
            <div>
              <div className="stat-val">{totalUsers}</div>
              <div className="stat-lbl">Customers</div>
            </div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-icon green">₹</div>
            <div>
              <div className="stat-val">{formatCurrency(totalBalance)}</div>
              <div className="stat-lbl">Total Balance</div>
            </div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-icon purple">T</div>
            <div>
              <div className="stat-val">{transactions.length}</div>
              <div className="stat-lbl">Transactions</div>
            </div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-icon blue">P</div>
            <div>
              <div className="stat-val">{pendingCount}</div>
              <div className="stat-lbl">Pending Requests</div>
            </div>
          </div>
        </section>

        {/* Users Tab */}
        {activeTab === 'users' && (
          <section className="admin-card">
            <div className="admin-card-header">
              <h2>Users</h2>
            </div>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Balance</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user._id}>
                    <td>
                      <div className="user-avatar-name">
                        <span className="user-avatar-circle">{user.name?.[0]?.toUpperCase() || 'U'}</span>
                        <span>{user.name}</span>
                      </div>
                    </td>
                    <td>{user.email}</td>
                    <td><span className={`role-badge ${user.role}`}>{user.role}</span></td>
                    <td className="text-bold">{formatCurrency(user.balance)}</td>
                    <td>{formatDate(user.createdAt)}</td>
                    <td>
                      <div className="action-btns">
                        <button className="btn-edit" onClick={() => openEdit(user)}>Edit</button>
                        <button className="btn-balance" onClick={() => openBalance(user)}>Balance</button>
                        <button className="btn-interest" onClick={() => openInterestModal(user)}>Interest</button>
                        <button className="btn-delete" disabled={user.role === 'admin'} onClick={() => deleteUser(user)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* Transactions Tab */}
        {activeTab === 'transactions' && (
          <section className="admin-card">
            <div className="admin-card-header">
              <h2>Transactions</h2>
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                <option value="all">All</option>
                <option value="deposit">Deposits</option>
                <option value="withdrawal">Withdrawals</option>
                <option value="interest">Interest</option>
                <option value="bill_payment">Bill payments</option>
                <option value="bill_payment_refund">Bill refunds</option>
              </select>
            </div>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>User</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((tx, index) => {
                  const isCredit = CREDIT_TYPES.has(tx.type);
                  return (
                    <tr key={tx._id || tx.transactionId || index}>
                      <td className="text-muted">{tx.transactionId || `TX${String(index + 1).padStart(4, '0')}`}</td>
                      <td>{tx.userName || '-'}</td>
                      <td><span className={`tx-badge ${tx.type}`}>{tx.type}</span></td>
                      <td className={isCredit ? 'text-green' : 'text-red'}>
                        {isCredit ? '+' : '-'} {formatCurrency(tx.amount)}
                      </td>
                      <td>{formatDate(tx.date)}</td>
                      <td>{tx.description || '-'}</td>
                    </tr>
                  );
                })}
                {filteredTransactions.length === 0 && (
                  <tr><td className="admin-empty" colSpan="6">No transactions found</td></tr>
                )}
              </tbody>
            </table>
          </section>
        )}

        {/* Deposits Tab */}
        {activeTab === 'deposits' && (
          <section className="admin-card">
            <div className="admin-card-header">
              <h2>Pending Deposit Requests</h2>
            </div>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Phone</th>
                  <th>Amount</th>
                  <th>Description</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingDeposits.map((request) => {
                  const requestUser = getRequestUser(request);
                  return (
                    <tr key={request._id}>
                      <td>{requestUser.name || '-'}</td>
                      <td>{requestUser.phoneNumber || '-'}</td>
                      <td className="text-green text-bold">{formatCurrency(request.amount)}</td>
                      <td>{request.description || '-'}</td>
                      <td>{formatDate(request.createdAt)}</td>
                      <td>
                        <div className="action-btns">
                          <button className="btn-balance" onClick={() => runAction(() => API.put(`/admin/deposits/${request._id}/approve`), 'Deposit approved')}>Approve</button>
                          <button className="btn-delete" onClick={() => rejectDeposit(request._id)}>Reject</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {pendingDeposits.length === 0 && (
                  <tr><td className="admin-empty" colSpan="6">No pending deposits</td></tr>
                )}
              </tbody>
            </table>
          </section>
        )}

        {/* Withdrawals Tab */}
        {activeTab === 'withdrawals' && (
          <section className="admin-card">
            <div className="admin-card-header">
              <h2>Pending Withdrawal Requests</h2>
            </div>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Phone</th>
                  <th>Amount</th>
                  <th>Description</th>
                  <th>Phone Check</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingWithdrawals.map((request) => {
                  const requestUser = getRequestUser(request);
                  return (
                    <tr key={request._id}>
                      <td>{requestUser.name || '-'}</td>
                      <td>{requestUser.phoneNumber || '-'}</td>
                      <td className="text-red text-bold">{formatCurrency(request.amount)}</td>
                      <td>{request.description || '-'}</td>
                      <td>
                        {request.requiresPhoneCall
                          ? (request.callCompleted ? 'Completed' : 'Required')
                          : 'Not required'}
                      </td>
                      <td>{formatDate(request.createdAt)}</td>
                      <td>
                        <div className="action-btns">
                          {request.requiresPhoneCall && !request.callCompleted && (
                            <button className="btn-edit" onClick={() => runAction(() => API.put(`/admin/withdrawals/${request._id}/call-completed`), 'Phone verification marked complete')}>Mark Call</button>
                          )}
                          <button className="btn-balance" onClick={() => runAction(() => API.put(`/admin/withdrawals/${request._id}/approve`), 'Withdrawal approved')}>Approve</button>
                          <button className="btn-delete" onClick={() => rejectWithdrawal(request._id)}>Reject</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {pendingWithdrawals.length === 0 && (
                  <tr><td className="admin-empty" colSpan="7">No pending withdrawals</td></tr>
                )}
              </tbody>
            </table>
          </section>
        )}

        {/* Interest Management Tab */}
        {activeTab === 'interest' && (
          <section className="admin-card">
            <div className="admin-card-header">
              <h2>Interest Management</h2>
              <button className="btn-balance" onClick={() => setBulkInterestModal(true)}>
                Credit Bulk Interest
              </button>
            </div>
            
            <div className="interest-info-card">
              <h3>Current Interest Rate: 3.5% p.a.</h3>
              <p>Monthly interest is calculated as: (Balance × 3.5%) / 12</p>
              <p>Interest is credited automatically to user's balance and recorded as a transaction.</p>
            </div>

            <table className="admin-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Current Balance</th>
                  <th>Monthly Interest (3.5%)</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.filter(u => u.role !== 'admin').map((user) => {
                  const monthlyInterest = (user.balance * 3.5 / 100) / 12;
                  return (
                    <tr key={user._id}>
                      <td>
                        <div className="user-avatar-name">
                          <span className="user-avatar-circle">{user.name?.[0]?.toUpperCase() || 'U'}</span>
                          <span>{user.name}</span>
                        </div>
                      </td>
                      <td>{user.email}</td>
                      <td className="text-bold">{formatCurrency(user.balance)}</td>
                      <td className="text-green">{formatCurrency(monthlyInterest)}</td>
                      <td>
                        <button className="btn-interest-action" onClick={() => openInterestModal(user)}>
                          Credit Interest
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {users.filter(u => u.role !== 'admin').length === 0 && (
                  <tr><td className="admin-empty" colSpan="5">No users found</td></tr>
                )}
              </tbody>
            </table>
          </section>
        )}
      </main>

      {/* Edit User Modal */}
      {editModal && (
        <div className="modal-overlay">
          <form className="modal" onSubmit={saveEdit}>
            <h2>Edit User</h2>
            <div className="modal-field">
              <label>Name</label>
              <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
            </div>
            <div className="modal-field">
              <label>Email</label>
              <input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} required />
            </div>
            <div className="modal-actions">
              <button type="button" className="modal-cancel" onClick={() => setEditModal(null)}>Cancel</button>
              <button type="submit" className="modal-save">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Balance Adjustment Modal */}
      {balanceModal && (
        <div className="modal-overlay">
          <form className="modal" onSubmit={saveBalance}>
            <h2>Adjust Balance</h2>
            <div className="modal-field">
              <label>User</label>
              <input value={balanceModal.name} disabled />
            </div>
            <div className="modal-field">
              <label>Type</label>
              <select value={balanceForm.type} onChange={(e) => setBalanceForm({ ...balanceForm, type: e.target.value })}>
                <option value="deposit">Deposit</option>
                <option value="withdrawal">Withdrawal</option>
              </select>
            </div>
            <div className="modal-field">
              <label>Amount</label>
              <input type="number" min="1" step="0.01" value={balanceForm.amount} onChange={(e) => setBalanceForm({ ...balanceForm, amount: e.target.value })} required />
            </div>
            <div className="modal-field">
              <label>Description</label>
              <input value={balanceForm.description} onChange={(e) => setBalanceForm({ ...balanceForm, description: e.target.value })} placeholder="Reason for adjustment" />
            </div>
            <div className="modal-actions">
              <button type="button" className="modal-cancel" onClick={() => setBalanceModal(null)}>Cancel</button>
              <button type="submit" className="modal-save">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Single User Interest Modal */}
      {interestModal && (
        <div className="modal-overlay">
          <form className="modal" onSubmit={creditInterest}>
            <h2>Credit Interest</h2>
            <div className="modal-field">
              <label>User</label>
              <input value={interestForm.userName} disabled />
            </div>
            <div className="modal-field">
              <label>Current Balance</label>
              <input value={formatCurrency(interestForm.balance)} disabled />
            </div>
            <div className="modal-field">
              <label>Interest Rate (% p.a.)</label>
              <input 
                type="number" 
                step="0.1" 
                value={interestForm.interestRate} 
                onChange={(e) => setInterestForm({ ...interestForm, interestRate: parseFloat(e.target.value) })}
                required 
              />
            </div>
            <div className="modal-field">
              <label>Month</label>
              <input 
                type="text" 
                value={interestForm.month} 
                onChange={(e) => setInterestForm({ ...interestForm, month: e.target.value })}
                required 
              />
            </div>
            <div className="modal-field">
              <label>Interest Amount</label>
              <input 
                type="number" 
                step="0.01" 
                value={interestForm.interestAmount} 
                onChange={(e) => setInterestForm({ ...interestForm, interestAmount: parseFloat(e.target.value) })}
                required 
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="modal-cancel" onClick={() => setInterestModal(null)}>Cancel</button>
              <button type="submit" className="modal-save">Credit Interest</button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk Interest Modal */}
      {bulkInterestModal && (
        <div className="modal-overlay">
          <div className="modal modal-large">
            <h2>Credit Bulk Interest</h2>
            <div className="modal-field">
              <label>Interest Rate (% p.a.)</label>
              <input 
                type="number" 
                step="0.1" 
                value={bulkInterestRate} 
                onChange={(e) => setBulkInterestRate(parseFloat(e.target.value))}
              />
            </div>
            <div className="modal-field">
              <label>Month</label>
              <input 
                type="text" 
                value={bulkInterestMonth} 
                onChange={(e) => setBulkInterestMonth(e.target.value)}
                placeholder="e.g., January 2026"
              />
            </div>
            <div className="interest-preview">
              <h4>Preview</h4>
              <table className="preview-table">
                <thead>
                  <tr><th>User</th><th>Balance</th><th>Monthly Interest</th></tr>
                </thead>
                <tbody>
                  {users.filter(u => u.role !== 'admin' && u.balance > 0).slice(0, 5).map(user => {
                    const monthlyInterest = (user.balance * bulkInterestRate / 100) / 12;
                    return (
                      <tr key={user._id}>
                        <td>{user.name}</td>
                        <td>{formatCurrency(user.balance)}</td>
                        <td className="text-green">{formatCurrency(monthlyInterest)}</td>
                      </tr>
                    );
                  })}
                  {users.filter(u => u.role !== 'admin' && u.balance > 0).length > 5 && (
                    <tr><td colSpan="3" className="text-muted">...and {users.filter(u => u.role !== 'admin' && u.balance > 0).length - 5} more users</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="modal-actions">
              <button type="button" className="modal-cancel" onClick={() => setBulkInterestModal(false)}>Cancel</button>
              <button type="button" className="modal-save" onClick={creditBulkInterest} disabled={calculatingInterest}>
                {calculatingInterest ? 'Processing...' : 'Credit Interest to All Users'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}