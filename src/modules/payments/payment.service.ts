import { paymentCollection } from "./payment.collection.ts";


const loadAllPayments = async () => {
  const payments = await paymentCollection.find().toArray();
  return payments;
};

export default {
  loadAllPayments,
};