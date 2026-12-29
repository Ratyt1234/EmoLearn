import React, { useState } from 'react';

function ChoicePrompt({ prompt, options }) {
  const [pick, setPick] = useState(null);
  return (
    <>
      <p><b>Real-life student scenario:</b> {prompt}</p>
      <div className="chips">
        {options.map((opt) => (
          <button
            key={opt.label}
            type="button"
            aria-pressed={pick === opt.label}
            onClick={() => setPick(opt.label)}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <p className="hint" aria-live="polite">
        {pick ? options.find((o) => o.label === pick).feedback : 'Choose a response to see what it reveals.'}
      </p>
    </>
  );
}

export function Triggers() {
  return (
    <>
      <p>
        A trigger is a cue that sets off an emotional reaction — often faster than we can think.
        Triggers are not always dramatic: a delayed reply, a crowded room, a grade, or a tone of
        voice can all activate them. They usually point to something we care about, such as
        belonging, fairness, rest, or recognition.
      </p>
      <p>
        <b>Why it helps:</b> noticing the cue <em>before</em> the intensity peaks gives you a
        choice about how to respond. Keeping a short note in your private journal after a strong
        feeling makes your own patterns easier to see.
      </p>
      <ChoicePrompt
        prompt="You send a message to a classmate about a group project and get no reply for two days. You feel a sudden flush of frustration. What is the most useful first step?"
        options={[
          {
            label: 'Assume they ignore me and send an angry message',
            feedback: 'The feeling makes sense, but acting at peak intensity often creates a new problem.',
          },
          {
            label: 'Pause, name the feeling, and check what story I am telling myself',
            feedback: 'This separates the cue (no reply) from the interpretation (they do not care), leaving room to ask calmly.',
          },
          {
            label: 'Pretend it does not bother me and avoid the project',
            feedback: 'Avoiding the conversation may quiet the feeling briefly, but the uncertainty tends to grow.',
          },
        ]}
      />
    </>
  );
}

export function AnxietyAndStress() {
  return (
    <>
      <p>
        Anxiety is your body preparing for something uncertain; stress is the wear of carrying too
        much for too long. Neither means you are weak. Both can be eased by lowering physiological
        arousal first, then taking one concrete step.
      </p>
      <p>
        A practical sequence: <b>ground</b> the body (slow exhales or 5-4-3-2-1), <b>shrink</b>
        the task into a two-minute action, and <b>check</b> the facts of the worry against what
        you have actually prepared.
      </p>
      <ChoicePrompt
        prompt="It is the night before an exam and your heart is racing. You keep re-reading the same page. What helps most right now?"
        options={[
          {
            label: 'Pull an all-nighter and drink more coffee',
            feedback: 'More arousal usually makes focus and recall worse, not better.',
          },
          {
            label: 'Do one minute of slow breathing, then pick three high-value topics for 15 minutes',
            feedback: 'Calming the body first and choosing a small, clear target restores a sense of control.',
          },
          {
            label: 'Scroll social media until I feel tired',
            feedback: 'Distraction can delay sleep and leave the worry waiting for you tomorrow.',
          },
        ]}
      />
    </>
  );
}

export function SelfAwareness() {
  return (
    <>
      <p>
        Self-awareness is the habit of noticing your emotions, body signals, and habits without
        immediately judging them. It is not about becoming perfectly calm — it is about knowing
        what is happening in time to act in line with your values.
      </p>
      <p>
        Try a two-minute check-in each day: name the feeling precisely, rate its intensity, and
        write one line about what was happening around it. Over weeks, your journal turns into a
        reliable map of your own patterns.
      </p>
      <ChoicePrompt
        prompt="After a busy week you snap at a friend who asked a simple question. Later you feel guilty. What is a self-aware response?"
        options={[
          {
            label: 'Tell myself I am just a bad person',
            feedback: 'Shame labels the whole person. Curiosity looks at the moment instead.',
          },
          {
            label: 'Notice I was depleted and overloaded, then apologise and explain briefly',
            feedback: 'Naming the real cause lets you take responsibility without self-attack.',
          },
          {
            label: 'Never think about it again',
            feedback: 'Skipping reflection tends to repeat the same pattern under the same stress.',
          },
        ]}
      />
    </>
  );
}

export function Empathy() {
  return (
    <>
      <p>
        Empathy means trying to understand another person's experience while respecting that you
        cannot know it completely. It differs from sympathy (feeling sorry for someone) and from
        fixing their problem right away.
      </p>
      <p>
        A simple structure: <b>listen</b> without interrupting, <b>reflect</b> what you heard,
        and <b>ask</b> whether they want comfort or help. Validation does not mean agreeing with
        everything — it means taking their feelings seriously.
      </p>
      <ChoicePrompt
        prompt="A roommate says they feel left out because everyone else made weekend plans without them. What reply shows empathy?"
        options={[
          {
            label: '“At least you get a quiet weekend — it could be worse.”',
            feedback: 'Minimising the feeling usually makes people feel less safe to share.',
          },
          {
            label: '“That sounds really painful. Do you want to talk about it, or shall we make a plan together?”',
            feedback: 'You acknowledge the hurt and offer choice rather than assuming what they need.',
          },
          {
            label: 'Immediately give five solutions to make new friends',
            feedback: 'Advice before acknowledgement can feel like the feeling is being skipped over.',
          },
        ]}
      />
    </>
  );
}

export function HealthyExpression() {
  return (
    <>
      <p>
        Emotions are information, not instructions. Healthy expression means telling the truth
        about what you feel in a way that protects both your own boundaries and the relationship.
        A useful formula is: <b>“I feel [emotion] when [specific event], because [need]. Could we
        [request]?”</b>
      </p>
      <p>
        You are allowed to feel anger, jealousy, or disappointment without acting on the first
        impulse. Pausing for even two breaths makes room for a response you can stand behind.
      </p>
      <ChoicePrompt
        prompt="A friend is repeatedly late to your study sessions and you feel resentful. Which message expresses the feeling clearly and respectfully?"
        options={[
          {
            label: '“You never care about my time. Forget it.”',
            feedback: 'Absolute language tends to put the other person on the defensive.',
          },
          {
            label: '“I feel frustrated when we start 30 minutes late, because I lose focus. Could we agree on a start time and message if we are running behind?”',
            feedback: 'It names the feeling, the concrete event, the need, and one workable request.',
          },
          {
            label: 'Say nothing and quietly stop going',
            feedback: 'Silence protects you in the short term but leaves the unmet need unresolved.',
          },
        ]}
      />
    </>
  );
}

export const EXTRA_LESSON_BODIES = {
  l4: Triggers,
  l5: AnxietyAndStress,
  l6: SelfAwareness,
  l7: Empathy,
  l8: HealthyExpression,
};
