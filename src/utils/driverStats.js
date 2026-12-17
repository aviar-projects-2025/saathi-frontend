// src/utils/driverStats.js

const normalizeCount = (value) => {
    if (
        value === undefined ||
        value === null ||
        value === ""
    ) {
        return null;
    }

    const count = Number(value);

    if (!Number.isFinite(count) || count < 0) {
        return null;
    }

    return Math.floor(count);
};

// ======================================================
// GET CONSISTENT DRIVER STATISTICS
// ======================================================

export const getDriverStats = (user = {}) => {
    const completedRideCount = normalizeCount(
        user?.completedRideCount
    );

    const ratingCount = normalizeCount(
        user?.ratingCount
    );

    const ratingAvg = Number(
        user?.ratingAvg
    );

    const hasRating =
        ratingCount !== null &&
        ratingCount > 0 &&
        Number.isFinite(ratingAvg) &&
        ratingAvg >= 1 &&
        ratingAvg <= 5;

    const rideLabel =
        completedRideCount === null
            ? "Ride count unavailable"
            : `${completedRideCount} ${
                completedRideCount === 1
                    ? "ride"
                    : "rides"
            }`;

    let ratingLabel;

    if (hasRating) {
        ratingLabel =
            `${ratingAvg.toFixed(1)} (${ratingCount})`;
    } else if (ratingCount === 0) {
        ratingLabel = "No rating yet";
    } else {
        ratingLabel = "Rating unavailable";
    }

    return {
        completedRideCount,
        ratingCount,
        ratingAvg: hasRating
            ? ratingAvg
            : null,
        hasRating,
        rideLabel,
        ratingLabel,
        trustLine:
            `${rideLabel} · ${ratingLabel}`,
    };
};

// ======================================================
// GET DRIVER TRUST LINE
// ======================================================

export const formatDriverTrustLine = (user) => {
    return getDriverStats(user).trustLine;
};

export default getDriverStats;