const ACCOUNT_TYPE_BY_ID = {
  victim: 'Savings Account',
  fraudster: 'Current Account',
  mule: 'Savings Account',
  ravi: 'Merchant Account',
  judge: 'Savings Account',
  supplier: 'Current Account',
};

const MASK_BY_ID = {
  victim: '•••• 1042',
  fraudster: '•••• 3819',
  mule: '•••• 7724',
  ravi: '•••• 5508',
  judge: '•••• 6190',
  supplier: '•••• 4821',
};

const UPI_BY_ID = {
  victim: 'aarav.sharma@horizon',
  fraudster: 'vikram.rao@metropay',
  mule: 'suresh.verma@apex',
  ravi: 'ravishop@janata',
  judge: 'honest.customer@crest',
  supplier: 'ramesh.patel@yessim',
};

export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function getAccountDisplayMeta(acc) {
  if (!acc) {
    return {
      initials: 'AC',
      upi: 'account@yessim',
      acctMask: '•••• 0000',
      accountType: 'Bank Account',
    };
  }
  const slug = String(acc.name || 'user')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '');

  return {
    initials: getInitials(acc.name),
    upi: acc.upi || UPI_BY_ID[acc.id] || `${slug}@yessim`,
    acctMask: acc.acctMask || MASK_BY_ID[acc.id] || '•••• 8402',
    accountType: acc.accountType || ACCOUNT_TYPE_BY_ID[acc.id] || 'External Account',
  };
}
