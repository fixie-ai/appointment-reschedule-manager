import React, { useState } from 'react';
import { UltravoxSessionStatus, UltravoxSession } from 'ultravox-client';

interface CallControlsProps {
  session: UltravoxSession | null;
  status: UltravoxSessionStatus;
  isStartingCall: boolean;
  onStartCall: (password: string) => void;
  onWrapUpCall: () => void;
  onEndCall: () => void;
}

const CallControls: React.FC<CallControlsProps> = ({
  session,
  status,
  isStartingCall,
  onStartCall,
  onWrapUpCall,
  onEndCall
}) => {
  const [password, setPassword] = useState("");
  const isCallActive = session && 
    status !== UltravoxSessionStatus.IDLE && 
    status !== UltravoxSessionStatus.DISCONNECTED;

  return (
    <>
      {!isCallActive ? (
        <form
          className="my-4 flex gap-4 justify-center"
          onSubmit={(event) => {
            event.preventDefault();
            if (!isStartingCall) {
              onStartCall(password);
            }
          }}
        >
          <input
            type="password"
            aria-label="Demo password"
            placeholder="Demo password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="px-4 py-3 border border-slate-300 rounded-md bg-white text-slate-700"
          />
          <button
            type="submit"
            disabled={isStartingCall}
            className={`bg-green-500 text-white border-none py-3 px-6 rounded-md font-medium cursor-pointer transition-colors hover:bg-green-600 ${isStartingCall && 'bg-slate-400 cursor-not-allowed hover:bg-slate-400'}`}
          >
            {isStartingCall ? "Starting Call..." : "Start Call"}
          </button>
        </form>
      ) : (
        <div className="flex justify-center gap-4 my-4">
          <button 
            onClick={onWrapUpCall} 
            className="bg-amber-400 text-amber-800 border-none py-2 px-4 rounded-md font-medium cursor-pointer transition-colors hover:bg-amber-500"
          >
            Wrap Up Call
          </button>
          <button 
            onClick={onEndCall} 
            className="bg-red-500 text-white border-none py-2 px-4 rounded-md font-medium cursor-pointer transition-colors hover:bg-red-600"
          >
            End Call
          </button>
        </div>
      )}
    </>
  );
};

export default CallControls;