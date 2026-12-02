import { createInterface, emitKeypressEvents } from 'node:readline';
import { stdin, stdout } from 'node:process';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { createUserSchema } from '../modules/users/user.validators.js';
import { createInitialAdmin } from '../modules/users/user.service.js';

function readPassword(prompt) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Run this command from an interactive terminal so the password can be hidden.');
  }

  emitKeypressEvents(stdin);
  stdin.setRawMode(true);
  stdin.resume();
  stdout.write(prompt);

  return new Promise((resolve, reject) => {
    let value = '';

    const cleanup = () => {
      stdin.removeListener('keypress', onKeypress);
      stdin.setRawMode(false);
      stdout.write('\n');
    };

    const onKeypress = (character, key = {}) => {
      if (key.ctrl && key.name === 'c') {
        cleanup();
        reject(new Error('Admin setup cancelled.'));
        return;
      }

      if (key.name === 'return' || key.name === 'enter') {
        cleanup();
        resolve(value);
        return;
      }

      if (key.name === 'backspace') {
        if (value.length > 0) {
          value = value.slice(0, -1);
          stdout.write('\b \b');
        }
        return;
      }

      if (character && !key.ctrl && !key.meta) {
        value += character;
        stdout.write('*');
      }
    };

    stdin.on('keypress', onKeypress);
  });
}

async function main() {
  const prompt = createInterface({ input: stdin, output: stdout });
  let name;
  let email;
  try {
    name = (await prompt.question('Administrator name: ')).trim();
    email = (await prompt.question('Administrator email: ')).trim();
  } finally {
    prompt.close();
  }

  const password = await readPassword('Administrator password (hidden): ');
  const confirmation = await readPassword('Confirm password (hidden): ');
  if (password !== confirmation) throw new Error('Passwords do not match.');

  const result = createUserSchema.safeParse({ name, email, password, role: 'admin' });
  if (!result.success) {
    const validationMessage = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid administrator details:\n${validationMessage}`);
  }

  await connectDatabase();
  const administrator = await createInitialAdmin(result.data);
  stdout.write(`Created administrator account for ${administrator.email}.\n`);
}

try {
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
