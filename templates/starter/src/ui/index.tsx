import { Button, PageHeader, useAppInfo } from '@offtab/app-sdk';
import { useState } from 'react';
import { Styles } from './styles.tsx';

const HomePage = () => {
  const { name, displayName } = useAppInfo();
  const [message, setMessage] = useState('');

  const sayHello = async () => {
    const response = await fetch(`offtab://apps/${name}/api/hello`, { method: 'POST' });
    // If the backend isn't running, Offtab answers with a message that says so.
    const answer = (await response.json()) as { message: string };
    setMessage(answer.message);
  };

  return (
    <div className="flex flex-col items-start gap-5 px-7 pt-2 pb-7">
      <Styles />
      <PageHeader title={displayName} />
      <Button variant="primary" onClick={() => void sayHello()}>
        Say hello
      </Button>
      <p>{message}</p>
    </div>
  );
};

export default HomePage;
