import React from 'react';
import { Header } from '../layout/Header';
import { ConversationalChat } from '../features/ConversationalChat';

export const StylistPage: React.FC = () => {
  return (
    <div className="flex flex-col h-screen bg-ivory">
      <Header variant="dark" />
      <ConversationalChat />
    </div>
  );
};
