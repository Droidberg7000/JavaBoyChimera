/**
 * Google Workspace REST Client for Gmail & Google Chat
 */

export interface GmailMessageHeader {
  name: string;
  value: string;
}

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  snippet?: string;
  from?: string;
  subject?: string;
  date?: string;
}

export interface ChatSpace {
  name: string;
  displayName?: string;
  type?: string;
}

export interface ChatMessage {
  name: string;
  text?: string;
  sender?: {
    displayName?: string;
  };
  createTime?: string;
}

// Convert Unicode string to base64url safely
function base64UrlEncode(str: string): string {
  const utf8Bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < utf8Bytes.byteLength; i++) {
    binary += String.fromCharCode(utf8Bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Gmail APIs
 */
export async function fetchGmailMessages(accessToken: string, query: string = ''): Promise<GmailMessageSummary[]> {
  try {
    const url = new URL('https://gmail.googleapis.com/gmail/v1/users/me/messages');
    url.searchParams.set('maxResults', '12');
    if (query) url.searchParams.set('q', query);

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gmail API Error (${res.status}): ${errText}`);
    }

    const data = await res.json();
    if (!data.messages || !Array.isArray(data.messages)) return [];

    // Fetch details for each message (header fields)
    const messagePromises = data.messages.map(async (item: { id: string; threadId: string }) => {
      const msgRes = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${item.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!msgRes.ok) return { id: item.id, threadId: item.threadId };
      const msgData = await msgRes.json();
      const headers: GmailMessageHeader[] = msgData.payload?.headers || [];
      const getHeader = (name: string) => headers.find(h => h.name.toLowerCase() === name.toLowerCase())?.value || '';

      return {
        id: item.id,
        threadId: item.threadId,
        snippet: msgData.snippet || '',
        from: getHeader('From'),
        subject: getHeader('Subject'),
        date: getHeader('Date'),
      };
    });

    return await Promise.all(messagePromises);
  } catch (error) {
    console.error('Failed to fetch Gmail messages:', error);
    throw error;
  }
}

export async function sendGmailEmail(
  accessToken: string,
  to: string,
  subject: string,
  bodyText: string
): Promise<any> {
  const rawEmail = [
    `To: ${to}`,
    `Subject: ${subject}`,
    `Content-Type: text/plain; charset="UTF-8"`,
    ``,
    bodyText,
  ].join('\r\n');

  const encodedMessage = base64UrlEncode(rawEmail);

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: encodedMessage }),
  });

  if (!res.ok) {
    const errorMsg = await res.text();
    throw new Error(`Failed to send email: ${errorMsg}`);
  }

  return await res.json();
}

/**
 * Google Chat APIs
 */
export async function fetchChatSpaces(accessToken: string): Promise<ChatSpace[]> {
  try {
    const res = await fetch('https://chat.googleapis.com/v1/spaces', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Google Chat Spaces Error (${res.status}): ${errText}`);
    }

    const data = await res.json();
    return data.spaces || [];
  } catch (error) {
    console.error('Failed to fetch Google Chat spaces:', error);
    throw error;
  }
}

export async function fetchChatMessages(accessToken: string, spaceName: string): Promise<ChatMessage[]> {
  try {
    const res = await fetch(`https://chat.googleapis.com/v1/${spaceName}/messages?pageSize=20`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Google Chat Messages Error (${res.status}): ${errText}`);
    }

    const data = await res.json();
    return data.messages || [];
  } catch (error) {
    console.error('Failed to fetch Chat messages:', error);
    throw error;
  }
}

export async function postChatMessage(
  accessToken: string,
  spaceName: string,
  text: string
): Promise<ChatMessage> {
  const res = await fetch(`https://chat.googleapis.com/v1/${spaceName}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to post message to Chat: ${errText}`);
  }

  return await res.json();
}
