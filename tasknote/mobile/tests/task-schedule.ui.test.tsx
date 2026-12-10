import { jest, test, expect } from '@jest/globals';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { TaskScheduleFields } from '../components/task-schedule-fields';
import { localDate } from '../services/dates';

jest.mock('../hooks/use-app', () => ({ useApp: () => ({
  colors: require('../theme/tokens').light, isDark: false, reducedMotion: true,
}) }));

async function setup(dueDate?: string, reminderAt?: string) {
  const onDueChange = jest.fn();
  const onReminderChange = jest.fn();
  await render(<TaskScheduleFields {...{ dueDate, reminderAt, onDueChange, onReminderChange }} />);
  return { onDueChange, onReminderChange };
}

test('today can be accepted without moving the calendar; quick shortcuts work', async () => {
  const { onDueChange } = await setup();
  await fireEvent.press(screen.getByRole('button', { name: 'Due date' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
  expect(onDueChange).toHaveBeenLastCalledWith(localDate());
  await fireEvent.press(screen.getByRole('button', { name: 'Due today' }));
  expect(onDueChange).toHaveBeenLastCalledWith(localDate());
});

test('reminder opens time on the due day and wheel changes stay editable until Done', async () => {
  const { onReminderChange } = await setup('2035-02-15');
  await fireEvent.press(screen.getByRole('button', { name: 'Due date' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Reminder time' }));
  expect(screen.getAllByTestId('schedule-picker')).toHaveLength(1);
  expect(screen.getByTestId('schedule-picker').props.mode).toBe('time');
  const chosen = new Date(2035, 1, 15, 16, 37);
  await fireEvent(screen.getByTestId('schedule-picker'), 'valueChange', {}, chosen);
  expect(onReminderChange).not.toHaveBeenCalled();
  expect(screen.getByTestId('schedule-picker').props.value.getMinutes()).toBe(37);
  await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
  expect(onReminderChange).toHaveBeenCalledWith(chosen.toISOString());
  expect(screen.queryByTestId('schedule-picker')).toBeNull();
});

test('cancel preserves the saved reminder; past times show a local error', async () => {
  const original = new Date(2035, 1, 15, 16, 37).toISOString();
  const { onReminderChange } = await setup('2035-02-15', original);
  await fireEvent.press(screen.getByRole('button', { name: 'Reminder time' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(onReminderChange).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Reminder date' }));
  await fireEvent(screen.getByTestId('schedule-picker'), 'valueChange', {}, new Date(2000, 0, 1));
  await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
  expect(screen.getByText('Choose a later time or change the reminder date.')).toBeTruthy();
  expect(onReminderChange).not.toHaveBeenCalled();
});

test('changing the reminder day before adding a reminder asks for time before saving', async () => {
  const { onReminderChange } = await setup();
  await fireEvent.press(screen.getByRole('button', { name: 'Reminder date' }));
  await fireEvent(screen.getByTestId('schedule-picker'), 'valueChange', {}, new Date(2035, 0, 2));
  await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
  expect(onReminderChange).not.toHaveBeenCalled();
  expect(screen.getByTestId('schedule-picker').props.mode).toBe('time');
  expect(localDate(screen.getByTestId('schedule-picker').props.value)).toBe('2035-01-02');
});
