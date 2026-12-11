export const simplifyDebts = (balances) => {
    const creditors = [];
    const debtors = [];

    for (const balance of balances) {
        if (balance.netBalance > 0) {
            creditors.push({
                user: balance.user,
                amount: balance.netBalance
            });
        }

        if (balance.netBalance < 0) {
            debtors.push({
                user: balance.user,
                amount: Math.abs(balance.netBalance)
            });
        }
    }

    creditors.sort((a, b) => b.amount - a.amount);
    debtors.sort((a, b) => b.amount - a.amount);

    const transactions = [];

    let i = 0;
    let j = 0;

    while (i < debtors.length && j < creditors.length) {
        const debtor = debtors[i];
        const creditor = creditors[j];

        const amount = Math.min(
            debtor.amount,
            creditor.amount
        );

        transactions.push({
            from: debtor.user,
            to: creditor.user,
            amount
        });

        debtor.amount -= amount;
        creditor.amount -= amount;

        if (debtor.amount === 0) {
            i++;
        }

        if (creditor.amount === 0) {
            j++;
        }
    }

    if (i !== debtors.length || j !== creditors.length) {
        throw new Error("Unable to reconcile group balances");
    }

    return transactions;
};

export const validateSettlement = (
    balances,
    paidBy,
    paidTo,
    amount
) => {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
        return {
            valid: false,
            message: "Invalid settlement amount"
        };
    }

    if (String(paidBy) === String(paidTo)) {
        return {
            valid: false,
            message: "Cannot settle with yourself"
        };
    }

    const sender = balances.find(
        (balance) => balance.user === String(paidBy)
    );

    const receiver = balances.find(
        (balance) => balance.user === String(paidTo)
    );

    if (!sender || !receiver) {
        return {
            valid: false,
            message: "Invalid settlement participants"
        };
    }

    if (sender.netBalance >= 0) {
        return {
            valid: false,
            message: "Sender has no outstanding debt"
        };
    }

    if (receiver.netBalance <= 0) {
        return {
            valid: false,
            message: "Receiver has no outstanding receivables"
        };
    }

    const maxAmount = Math.min(
        Math.abs(sender.netBalance),
        receiver.netBalance
    );

    if (amount > maxAmount) {
        return {
            valid: false,
            message: "Settlement exceeds outstanding balance",
            maxAmount
        };
    }

    return {
        valid: true,
        maxAmount
    };
};