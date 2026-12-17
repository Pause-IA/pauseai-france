import { describe, expect, it } from 'vitest'
import { mailBienvenue, mailBienvenueReferent } from '../src/lib/onboarding/emails'
import type { Inscription } from '../src/lib/onboarding/parcours'

// Les réponses aux mails de bienvenue vont à l'équipe d'accueil, pas à contact@.
const ada: Inscription = {
	prenom: 'Ada',
	nom: 'Lovelace',
	email: 'ada@example.org',
	telephone: '',
	ville: { nom: 'Quimper' },
	discordDeja: '',
	groupeLocal: '',
	referent: false,
	presentation: ''
}

describe('mails de bienvenue', () => {
	it('bénévole et référent·e : replyTo onboarding@pauseia.fr', () => {
		expect(mailBienvenue(ada).replyTo).toBe('onboarding@pauseia.fr')
		expect(mailBienvenueReferent({ ...ada, referent: true }).replyTo).toBe('onboarding@pauseia.fr')
	})
})
