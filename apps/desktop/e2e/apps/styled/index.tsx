import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Toggle,
  usePortalContainer,
} from '@offtab/app-sdk';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import './index.css';

const STYLES = new URL(/* @vite-ignore */ 'index.css', import.meta.url).href;

const Page = () => {
  const [isOn, setIsOn] = useState(false);
  return (
    <div className="flex flex-col gap-5 px-7 pt-2 pb-7">
      <link rel="stylesheet" href={STYLES} precedence="default" />
      <PageHeader title="Reading list" actions={<Button variant="primary">Add book</Button>}>
        Books to read next
      </PageHeader>
      <Card data-testid="card">
        <Input aria-label="Title" placeholder="Title" />
        <Badge tone="ok">Ready</Badge>
        <Toggle label="Remind me" isOn={isOn} onChange={setIsOn} />
      </Card>
      <EmptyState title="No books yet">Add one to start.</EmptyState>
      <p className="rounded-md p-[17px] text-muted">In the page</p>
      {createPortal(<p className="fixed bottom-0 p-[17px]">In the body</p>, document.body)}
      {createPortal(
        <p className="fixed right-0 bottom-0 bg-accent">In a menu</p>,
        usePortalContainer(),
      )}
    </div>
  );
};

export default Page;
