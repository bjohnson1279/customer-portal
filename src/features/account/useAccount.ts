import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

/** The signed-in customer's own account. */
export function useAccount() {
  return useQuery({
    queryKey: ['account'],
    queryFn: async () => (await axios.get('/api/v1/customers/me')).data,
  });
}
