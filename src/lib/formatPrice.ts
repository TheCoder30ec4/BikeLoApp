export const formatPrice = (rupees: number) => `₹ ${Math.round(rupees).toLocaleString('en-IN')}/-`;
