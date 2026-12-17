const { Payment, Invoice } = require('../models');
const { sequelize } = require('../models');
const { generateInvoiceNumber } = require('../utils/helpers');

// Record a payment and update invoice status atomically.
async function recordPayment({ invoiceId, studentId, amount, method, reference, receivedBy }) {
  return sequelize.transaction(async (t) => {
    const invoice = invoiceId ? await Invoice.findByPk(invoiceId, { transaction: t, lock: t.LOCK.UPDATE }) : null;
    const payAmount = parseFloat(amount);
    if (!payAmount || payAmount <= 0) throw new Error('Invalid payment amount');

    const payment = await Payment.create({
      invoiceId: invoice ? invoice.id : null,
      studentId,
      amount: payAmount,
      method: method || 'Cash',
      reference: reference || null,
      receivedBy: receivedBy || null,
      status: 'Completed',
    }, { transaction: t });

    if (invoice) {
      const paid = await Payment.sum('amount', {
        where: { invoiceId: invoice.id, status: 'Completed' },
        transaction: t,
      });
      const total = parseFloat(invoice.amount) - parseFloat(invoice.discount || 0);
      const newStatus = paid >= total ? 'Paid' : 'Partially Paid';
      await invoice.update({ status: newStatus }, { transaction: t });
    }
    return payment;
  });
}

async function generateInvoice({ studentId, feeStructureId, amount, discount = 0, dueDate, academicYearId, semesterId }) {
  const count = await Invoice.count();
  return Invoice.create({
    invoiceNumber: generateInvoiceNumber(count + 1),
    studentId,
    feeStructureId: feeStructureId || null,
    academicYearId: academicYearId || null,
    semesterId: semesterId || null,
    amount,
    discount,
    dueDate: dueDate || null,
    status: 'Unpaid',
  });
}

module.exports = { recordPayment, generateInvoice };
