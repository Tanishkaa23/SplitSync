const createBalance = (userId) => ({
    user: String(userId),
    totalPaid: 0,
    totalShare: 0,
    settlementsSent: 0,
    settlementsReceived: 0,
    netBalance: 0
});

export const calculateBalances = (
    members,
    expenses,
    settlements
) => {
    const balances = new Map();

    const getBalance = (userId) => {
        const id = String(userId?._id ?? userId);

        if (!balances.has(id)) {
            balances.set(id, createBalance(id));
        }

        return balances.get(id);
    };

    for (const member of members) {
        getBalance(member.user);
    }

    for (const expense of expenses) {
        const payer = getBalance(expense.paidBy);

        payer.totalPaid += expense.amount;

        for (const split of expense.splits) {
            const participant = getBalance(split.user);

            participant.totalShare += split.amount;
        }
    }

    for (const settlement of settlements) {
        const sender = getBalance(settlement.paidBy);
        const receiver = getBalance(settlement.paidTo);

        sender.settlementsSent += settlement.amount;
        receiver.settlementsReceived += settlement.amount;
    }

    for (const balance of balances.values()) {
        balance.netBalance =
            balance.totalPaid -
            balance.totalShare +
            balance.settlementsSent -
            balance.settlementsReceived;

        if (
            !Object.values(balance)
                .filter((value) => typeof value === "number")
                .every(Number.isSafeInteger)
        ) {
            throw new Error("Financial amount exceeds safe integer range");
        }
    }

    const result = Array.from(balances.values());

    const total = result.reduce(
        (sum, balance) => sum + BigInt(balance.netBalance),
        0n
    );

    if (total !== 0n) {
        throw new Error("Inconsistent group financial records");
    }

    return result;
};