import { UserAttributesConfig, UserAttributeMapping } from 'lib/env';
import { User } from 'types';

/**
 * Checks if the config is domain-specific (has keys starting with @)
 */
function isDomainSpecific(config: UserAttributesConfig): boolean {
  return Object.keys(config).some((key) => key.startsWith('@'));
}

/**
 * Gets the domain from an email address
 */
function extractDomain(email: string): string {
  const match = email.match(/@(.+)$/);
  return match ? `@${match[1]}` : '';
}

/**
 * Gets the appropriate attribute mapping for a user's email domain
 */
function getAttributeMappingForEmail(config: UserAttributesConfig, email: string): UserAttributeMapping {
  if (!isDomainSpecific(config)) {
    return config as UserAttributeMapping;
  }

  const domain = extractDomain(email);
  const domainConfig = config as Record<string, UserAttributeMapping>;

  // Return domain-specific config if found, otherwise return empty mapping
  return domainConfig[domain] || {};
}

/**
 * Applies user attribute configuration to generate SAML claims
 */
export function buildUserAttributes(user: User, config: UserAttributesConfig | null): Record<string, string> {
  const baseUser = {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
  };

  // If no config, return default behavior (backward compatibility)
  if (!config) {
    return {
      email: baseUser.email,
      firstName: baseUser.firstName,
      lastName: baseUser.lastName,
      id: baseUser.id,
    };
  }

  const attributeMapping = getAttributeMappingForEmail(config, user.email);
  const result: Record<string, string> = {};

  // Process each configured attribute
  for (const [claimName, sourceValue] of Object.entries(attributeMapping)) {
    if (sourceValue in baseUser) {
      // Map from user object property
      result[claimName] = baseUser[sourceValue as keyof typeof baseUser];
    } else {
      // Use as static value
      result[claimName] = sourceValue;
    }
  }

  // Always include email for backward compatibility
  if (!result.email && !result.mail) {
    result.email = baseUser.email;
  }

  return result;
}

/**
 * Gets all configured claim names for introspection
 */
export function getConfiguredClaimNames(config: UserAttributesConfig | null, email?: string): string[] {
  if (!config) {
    return ['email', 'firstName', 'lastName', 'id'];
  }

  if (email) {
    const mapping = getAttributeMappingForEmail(config, email);
    return Object.keys(mapping);
  }

  if (isDomainSpecific(config)) {
    // Return all unique claim names across all domains
    const allClaims = new Set<string>();
    Object.values(config as Record<string, UserAttributeMapping>).forEach((mapping) => {
      Object.keys(mapping).forEach((claim) => allClaims.add(claim));
    });
    return Array.from(allClaims);
  }

  return Object.keys(config as UserAttributeMapping);
}
