import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useSession } from '../session';
import { FormField } from '@/components/FormField';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export function LoginPage(): JSX.Element {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | undefined>();
  const { refresh } = useSession();
  const navigate = useNavigate();

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setError(undefined);
    try {
      await api.login({ identifier, password });
      await refresh();
      navigate('/notes');
    } catch (caught) {
      // The identifier field keeps what was typed; only the password clears.
      setError(caught instanceof Error ? caught.message : 'Sign-in failed');
      setPassword('');
    }
  }

  return (
    <Card className="mx-auto w-full max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1>Sign in</h1>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} data-testid="login-form" className="grid gap-4">
          <FormField label="Email or user name" htmlFor="login-identifier">
            <Input
              id="login-identifier"
              name="identifier"
              data-testid="login-identifier"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
            />
          </FormField>
          <FormField label="Password" htmlFor="login-password">
            <Input
              id="login-password"
              name="password"
              type="password"
              data-testid="login-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </FormField>
          <Button type="submit" data-testid="login-submit">
            Sign in
          </Button>
          {error ? (
            <Alert variant="destructive" data-testid="login-error">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}
