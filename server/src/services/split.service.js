const invalidSplit = (message) => {
    const error = new Error(message);
    error.status = 400;
    throw error;
};

const splitEqually = (amount, splits) => {
    const baseAmount = Math.floor(amount / splits.length);
    const remainder = amount % splits.length;

    return splits.map((split, index) => ({
        user: split.user,
        amount: baseAmount + (index < remainder ? 1 : 0)
    }));
};

const splitByExactAmount = (amount, splits) => {
    const valid = splits.every(
        (split) => Number.isSafeInteger(split.value) && split.value >= 0
    );

    if (!valid) {
        invalidSplit("Exact amounts must be non-negative integers");
    }

    const total = splits.reduce(
        (sum, split) => sum + BigInt(split.value),0n
    );

    if (total !== BigInt(amount)) {
        invalidSplit("Split amounts must equal the expense amount");
    }

    return splits.map((split) => ({
        user: split.user,
        amount: split.value,
        value: split.value
    }));
};

const distributeByWeight = (amount, splits, weights) => {
    const totalWeight = weights.reduce(
        (sum, weight) => sum + weight, 0n
    );

    if (totalWeight <= 0n) {
        invalidSplit("Total weight must be positive");
    }

    const allocations = splits.map((split, index) => {
        const numerator = BigInt(amount) * weights[index];

        return {
            user: split.user,
            value: split.value,
            amount: Number(numerator / totalWeight),
            remainder: numerator % totalWeight,
            index
        };
    });

    const allocatedAmount = allocations.reduce(
        (sum, split) => sum + split.amount, 0
    );

    const remaining = amount - allocatedAmount;

    const sorted = [...allocations].sort((a, b) => {
        if (a.remainder === b.remainder) {
            return a.index - b.index;
        }

        return a.remainder > b.remainder ? -1 : 1;
    });

    for (let i = 0; i < remaining; i++) {
        sorted[i].amount++;
    }

    return allocations.map(({ user, amount, value }) => ({
        user,
        amount,
        value
    }));
};

const splitByPercentage = (amount, splits) => {
    const weights = splits.map((split) => {
        const value = split.value;

        if (
            typeof value !== "number" ||
            !Number.isFinite(value) ||
            value < 0 ||
            value > 100
        ) {
            invalidSplit("Invalid percentage");
        }

        const basisPoints = Math.round(value * 100);

        if (Math.abs(value * 100 - basisPoints) > 0.000001) {
            invalidSplit("Percentages support up to two decimal places");
        }

        return BigInt(basisPoints);
    });

    const total = weights.reduce(
        (sum, weight) => sum + weight,
        0n
    );

    if (total !== 10000n) {
        invalidSplit("Percentages must add up to 100");
    }

    return distributeByWeight(amount, splits, weights);
};

const splitByShares = (amount, splits) => {
    const weights = splits.map((split) => {
        if (
            !Number.isSafeInteger(split.value) ||
            split.value <= 0
        ) {
            invalidSplit("Shares must be positive integers");
        }

        return BigInt(split.value);
    });

    return distributeByWeight(amount, splits, weights);
};

export const calculateSplits = (amount, splitType, splits) => {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
        invalidSplit("Invalid expense amount");
    }

    if (!Array.isArray(splits) || splits.length === 0) {
        invalidSplit("At least one participant is required");
    }

    if (splits.some((split) => !split?.user)) {
        invalidSplit("Invalid participant");
    }

    const userIds = splits.map((split) => String(split.user));

    if (new Set(userIds).size !== userIds.length) {
        invalidSplit("Duplicate participants are not allowed");
    }

    switch (splitType) {
        case "equal":
            return splitEqually(amount, splits);

        case "exact":
            return splitByExactAmount(amount, splits);

        case "percentage":
            return splitByPercentage(amount, splits);

        case "shares":
            return splitByShares(amount, splits);

        default:
            invalidSplit("Invalid split type");
    }
};