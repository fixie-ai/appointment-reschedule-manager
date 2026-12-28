import { appointmentDetails as details } from "../src/config/appointment";
import { ACTION_DESCRIPTIONS } from "../src/config/states";
import { getInstructionsFromTemplate, getSystemPrompt } from "../src/config/systemPrompt";
import { initializeStateMachine } from "../src/stateMachine/stateMachine";
import { getTemplate } from "../src/stateMachine/stateMachineBuilder";

// The settings of each call. They stay on the server, so that visitors can't change them.
export function getCallConfig() {
  const initialCallState = initializeStateMachine();
  return {
    systemPrompt: getSystemPrompt(details),
    // An Inworld voice, which every plan can use. Voices from other providers need a paid plan.
    voice: "Ashley",
    maxDuration: "600s",
    firstSpeakerSettings: {
      user: {},
    },
    initialMessages: [
      {
        role: "MESSAGE_ROLE_USER",
        text: getInstructionsFromTemplate(
          getTemplate(initialCallState.currentState)({
            details,
            callData: initialCallState.callData,
            previousState: initialCallState.previousState
          })
        ),
      },
    ],
    selectedTools: [
      {
        toolName: "hangUp",
      },
      {
        temporaryTool: {
          modelToolName: "updateState",
          description: "Updates the current state and call data. Only use actions that are valid for the current state.",
          client: {},
          dynamicParameters: [
            {
              name: "action",
              location: "PARAMETER_LOCATION_BODY",
              schema: {
                type: "string",
                enum: Object.keys(ACTION_DESCRIPTIONS),
                description: "The action to perform in the current state. IMPORTANT: Only use actions that are valid for the current state. For example, in 'reschedule_offering' state, you can only use 'new_date_confirmed' or 'cancel_appointment'.",
              },
            },
            {
              name: "additionalData",
              location: "PARAMETER_LOCATION_BODY",
              schema: {
                type: "object",
                description: "Additional data to update in the call state.",
                additionalProperties: true
              },
            },
          ],
          defaultReaction: "AGENT_REACTION_SPEAKS_ONCE",
        },
      },
      {
        temporaryTool: {
          modelToolName: "checkDesiredDate",
          description:
            "Check if the desired date is available for an appointment.",
          client: {},
          dynamicParameters: [
            {
              name: "date",
              location: "PARAMETER_LOCATION_BODY",
              schema: {
                type: "string",
                format: "date-time",
                description: "The ISO 8601 datetime to check.",
              },
            },
          ],
        },
      },
    ],
  };
}
