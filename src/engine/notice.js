function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

/**
 * Build a plain-language notice for an account holder explaining a hold decision.
 */
export function buildNotice(account, result, txIds = []) {
  const name = account?.name || 'Account Holder';
  const bank = account?.bank || 'Simulated Bank';
  const held = Number(result?.hold ?? 0);
  const free = Number(result?.free ?? 0);
  const balance = Number(result?.balance ?? held + free);
  const idList = Array.isArray(txIds) && txIds.length > 0 ? txIds.join(', ') : 'None';

  if (held <= 0) {
    return [
      `Notice for ${name} (${bank}):`,
      `Held amount: ${formatINR(0)}. Available to use: ${formatINR(balance)}.`,
      `No suspicious funds are held under our stated model (Transactions reviewed: ${idList}).`,
      `The bank officer makes the final decision. (SIMULATED – no real money)`,
    ].join('\n');
  }

  const isFullFreeze = free === 0 && held === balance;
  const reasonLine = isFullFreeze
    ? `Full account freeze applied under current practice pending review of transaction(s): ${idList}.`
    : `Under our stated model (Lowest Intermediate Balance Rule), at most ${formatINR(held)} could be linked to reported transaction(s) ${idList}. Your remaining ${formatINR(free)} is free to use.`;

  return [
    `Notice for ${name} (${bank}):`,
    `Held amount: ${formatINR(held)} | Available to use: ${formatINR(free)} (Total balance: ${formatINR(balance)}).`,
    `Reason: ${reasonLine}`,
    `How to submit evidence: Share an invoice, UPI receipt, or delivery proof referencing ${idList} with the branch or cyber-cell desk to request release of contested funds.`,
    `The bank officer makes the final decision. (SIMULATED – no real money)`,
  ].join('\n');
}
