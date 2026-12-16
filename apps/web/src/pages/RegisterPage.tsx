import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useSession } from '../session';
import { FormField } from '@/components/FormField';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export function RegisterPage(): JSX.Element {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    userName: '',
    password: '',
  });
  const [error, setError] = useState<string | undefined>();
  const { refresh } = useSession();
  const navigate = useNavigate();

  function field(name: keyof typeof form) {
    return {
      id: `register-${name}`,
      name,
      'data-testid': `register-${name}`,
      value: form[name],
      onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
        setForm((current) => ({ ...current, [name]: event.target.value })),
    };
  }

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setError(undefined);
    try {
      await api.register(form);
      // Registration does not sign you in, so do it here and land on the notes
      // list, which is what the specification describes.
      await api.login({ identifier: form.userName, password: form.password });
      await refresh();
      navigate('/notes');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Registration failed');
    }
  }

  return (
    <Card className="mx-auto w-full max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1>Register</h1>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} data-testid="register-form" className="grid gap-4">
          <FormField label="First name" htmlFor="register-firstName">
            <Input {...field('firstName')} />
          </FormField>
          <FormField label="Last name" htmlFor="register-lastName">
            <Input {...field('lastName')} />
          </FormField>
          <FormField label="Email" htmlFor="register-email">
            <Input {...field('email')} />
          </FormField>
          <FormField label="User name" htmlFor="register-userName">
            <Input {...field('userName')} />
          </FormField>
          <FormField label="Password" htmlFor="register-password">
            <Input type="password" {...field('password')} />
          </FormField>
          <Button type="submit" data-testid="register-submit">
            Register
          </Button>
          {error ? (
            <Alert variant="destructive" data-testid="register-error">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}
