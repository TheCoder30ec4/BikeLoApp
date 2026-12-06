import { Redirect } from 'expo-router';
import { useAuth } from '@/src/contexts/AuthContext';

export default function Index() {
  const { status } = useAuth();
  if (status === 'restoring') return null;
  return <Redirect href="/(tabs)/home" />;
}
