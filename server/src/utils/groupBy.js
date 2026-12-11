export const groupBy = (records, field) => {
    const result = new Map();

    for (const record of records) {
        const key = String(record[field]);

        if (!result.has(key)) {
            result.set(key, []);
        }

        result.get(key).push(record);
    }

    return result;
};