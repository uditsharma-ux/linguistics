import React from 'react';
import { ConversationalChat } from '../features/ConversationalChat';

export const StylistPage: React.FC = () => {
  return (
    <div className="flex flex-col h-[calc(100vh-56px)] lg:h-[calc(100vh-64px)] bg-ivory">
      <ConversationalChat />
    </div>
  );
};
