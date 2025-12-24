import { fetchPrivateKey, fetchPublicKey } from 'utils';

export type UserAttributeMapping = Record<string, string>;
export type DomainSpecificAttributes = Record<string, UserAttributeMapping>;
export type UserAttributesConfig = UserAttributeMapping | DomainSpecificAttributes;

function parseUserAttributes(): UserAttributesConfig | null {
  const userAttributesEnv = process.env.USER_ATTRIBUTES;

  if (!userAttributesEnv) {
    return null;
  }

  try {
    const parsed = JSON.parse(userAttributesEnv);

    // Validate that it's an object
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      console.warn('USER_ATTRIBUTES must be a valid JSON object');
      return null;
    }

    return parsed as UserAttributesConfig;
  } catch (error) {
    console.warn('Failed to parse USER_ATTRIBUTES:', error);
    return null;
  }
}

const appUrl =
  process.env.APP_URL ||
  `https://${process.env.VERCEL_BRANCH_URL}` ||
  `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` ||
  'http://localhost:4000';
const entityId = process.env.ENTITY_ID || 'https://saml.example.com/entityid';
const privateKey = fetchPrivateKey();
const publicKey = fetchPublicKey();
const userAttributes = parseUserAttributes();

const config = {
  appUrl,
  entityId,
  privateKey,
  publicKey,
  userAttributes,
};

export default config;
