import { json, type RequestHandler } from '@sveltejs/kit'

import { env as privateEnv } from '$env/dynamic/private'

interface DonVirementRequest {
	prenom: string
	nom: string
	email: string
	montant: number
	adresse?: string
	complement?: string
	codePostal?: string
	ville?: string
	pays?: string
}

interface Api4Result<T = Record<string, unknown>> {
	version?: number
	count?: number
	values?: T[]
	error_message?: string
	error_code?: number
}

interface ContactRecord {
	id: number
}

interface AddressRecord {
	id: number
}

interface NomRecord {
	first_name?: string | null
	last_name?: string | null
}

/* Code ISO du formulaire -> nom du pays tel que CiviCRM le stocke
   (`civicrm_country.name`, en anglais), qui est ce que résout le
   pseudo-constant `country_id:name`. On passe par une table explicite plutôt
   que par l'ISO : selon les versions, `country_id:abbr` n'est pas résolu, et
   une adresse sans pays sur un reçu fiscal n'est pas acceptable. */
const PAYS_CIVICRM: Record<string, string> = {
	FR: 'France',
	BE: 'Belgium',
	CH: 'Switzerland',
	LU: 'Luxembourg',
	DE: 'Germany',
	ES: 'Spain',
	IT: 'Italy',
	NL: 'Netherlands',
	PT: 'Portugal',
	GB: 'United Kingdom',
	CA: 'Canada',
	US: 'United States'
}

interface EmailRecord {
	id: number
	contact_id: number
	email: string
}

async function callApi4<T = Record<string, unknown>>(
	entity: string,
	action: string,
	params: Record<string, unknown> = {}
): Promise<Api4Result<T>> {
	const base = (privateEnv.CIVICRM_BASE_URL || '').replace(/\/+$/, '')
	const apiKey = privateEnv.CIVICRM_API_KEY || ''
	if (!base || !apiKey) throw new Error('Missing required CiviCRM configuration')

	const url = `${base}/civicrm/ajax/api4/${encodeURIComponent(entity)}/${encodeURIComponent(action)}`

	const headers: Record<string, string> = {
		'X-Requested-With': 'XMLHttpRequest',
		Accept: 'application/json',
		Authorization: `Bearer ${apiKey}`,
		'X-Civi-Auth': `Bearer ${apiKey}`,
		'Content-Type': 'application/x-www-form-urlencoded'
	}

	const siteKey = (privateEnv.CIVICRM_SITE_KEY || '').trim()
	if (!siteKey) {
		throw new Error('Missing required CiviCRM site key')
	}
	headers['X-Civi-Key'] = siteKey

	const payloadEncoded = new URLSearchParams({ params: JSON.stringify(params) }).toString()

	const response = await fetch(url, {
		method: 'POST',
		headers,
		body: payloadEncoded
	})

	if (!response.ok) {
		let bodyText = ''
		try {
			bodyText = await response.text()
		} catch {
			// ignore
		}
		const snippet = bodyText ? `\nBody: ${bodyText.substring(0, 500)}` : ''
		throw new Error(
			`${entity}.${action} HTTP ${response.status.toString()}: ${response.statusText}${snippet}`
		)
	}

	const data = (await response.json()) as Api4Result<T>

	if (data.error_message) {
		throw new Error(data.error_message)
	}

	return data
}

function generateReference(): string {
	const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
	const suffix = Array.from(
		{ length: 6 },
		() => chars[Math.floor(Math.random() * chars.length)]
	).join('')
	return `DON-${suffix}`
}

export const POST: RequestHandler = async ({ request }) => {
	try {
		const data = (await request.json()) as DonVirementRequest

		// Validate required fields
		if (!data.prenom.trim()) {
			return json({ success: false, error: 'Le prénom est requis' }, { status: 400 })
		}
		if (!data.nom.trim()) {
			return json({ success: false, error: 'Le nom est requis' }, { status: 400 })
		}

		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
		if (!data.email || !emailRegex.test(data.email)) {
			return json({ success: false, error: "Format d'adresse e-mail invalide" }, { status: 400 })
		}

		if (!data.montant || data.montant < 1) {
			return json({ success: false, error: 'Le montant minimum est de 1€' }, { status: 400 })
		}

		/* Adresse postale : le reçu fiscal doit la comporter (art. 200 du CGI),
		   elle est donc obligatoire au même titre que le nom. */
		const adresse = data.adresse?.trim() ?? ''
		if (!adresse) {
			return json({ success: false, error: "L'adresse est requise" }, { status: 400 })
		}
		const ville = data.ville?.trim() ?? ''
		if (!ville) {
			return json({ success: false, error: 'La ville est requise' }, { status: 400 })
		}

		const paysCode = (data.pays?.trim() || 'FR').toUpperCase()
		const paysCivicrm = PAYS_CIVICRM[paysCode]
		if (!paysCivicrm) {
			return json({ success: false, error: "Ce pays n'est pas pris en charge" }, { status: 400 })
		}

		const codePostal = data.codePostal?.trim() ?? ''
		if (!codePostal) {
			return json({ success: false, error: 'Le code postal est requis' }, { status: 400 })
		}
		if (paysCode === 'FR' && !/^\d{5}$/.test(codePostal)) {
			return json(
				{ success: false, error: 'Le code postal doit comporter 5 chiffres' },
				{ status: 400 }
			)
		}

		const reference = generateReference()

		// Find contact by email
		const emailResult = await callApi4<EmailRecord>('Email', 'get', {
			select: ['id', 'contact_id', 'email'],
			where: [['email', '=', data.email]],
			orderBy: { id: 'ASC' },
			limit: 1
		})

		let contactId: number
		let needsEmailCreation = false
		let contactExistant = false

		if (emailResult.count && emailResult.count > 0 && emailResult.values) {
			const emailRecord = emailResult.values[0]
			const candidateId = Number(emailRecord.contact_id)
			if (candidateId && candidateId > 0) {
				// Verify contact exists (guard against orphaned email)
				const contactLookup = await callApi4<ContactRecord>('Contact', 'get', {
					select: ['id'],
					where: [['id', '=', candidateId]],
					limit: 1
				})
				if (contactLookup.count && contactLookup.values && contactLookup.values.length > 0) {
					contactId = candidateId
					contactExistant = true
				} else {
					// Orphaned email: create contact and reassign email
					const contactResult = await callApi4<ContactRecord>('Contact', 'create', {
						values: {
							contact_type: 'Individual',
							first_name: data.prenom.trim(),
							last_name: data.nom.trim(),
							display_name: `${data.prenom.trim()} ${data.nom.trim()}`,
							source: 'pauseia.fr'
						}
					})
					if (!contactResult.values || contactResult.values.length === 0) {
						throw new Error('Failed to create contact')
					}
					contactId = contactResult.values[0].id
					await callApi4('Email', 'save', {
						match: ['id'],
						records: [
							{
								id: emailRecord.id,
								contact_id: contactId,
								is_primary: true,
								'location_type_id:label': 'Domicile'
							}
						]
					})
				}
			} else {
				// No valid contact_id: create contact and reassign email
				const contactResult = await callApi4<ContactRecord>('Contact', 'create', {
					values: {
						contact_type: 'Individual',
						first_name: data.prenom.trim(),
						last_name: data.nom.trim(),
						display_name: `${data.prenom.trim()} ${data.nom.trim()}`,
						source: 'pauseia.fr'
					}
				})
				if (!contactResult.values || contactResult.values.length === 0) {
					throw new Error('Failed to create contact')
				}
				contactId = contactResult.values[0].id
				await callApi4('Email', 'save', {
					match: ['id'],
					records: [
						{
							id: emailRecord.id,
							contact_id: contactId,
							is_primary: true,
							'location_type_id:label': 'Domicile'
						}
					]
				})
			}
		} else {
			// No email found: create contact and email
			const contactResult = await callApi4<ContactRecord>('Contact', 'create', {
				values: {
					contact_type: 'Individual',
					first_name: data.prenom.trim(),
					last_name: data.nom.trim(),
					display_name: `${data.prenom.trim()} ${data.nom.trim()}`,
					source: 'pauseia.fr'
				}
			})
			if (!contactResult.values || contactResult.values.length === 0) {
				throw new Error('Failed to create contact')
			}
			contactId = contactResult.values[0].id
			needsEmailCreation = true
		}

		if (needsEmailCreation) {
			await callApi4('Email', 'create', {
				values: {
					contact_id: contactId,
					email: data.email,
					is_primary: true,
					'location_type_id:label': 'Domicile'
				}
			})
		}

		/* Nom et prénom : on ne complète que ce qui est VIDE sur la fiche.

		   Écraser systématiquement exposerait un nom tenu à la main — celui d'un
		   journaliste ou d'un élu — à une saisie hâtive du formulaire de don. Ne
		   jamais rien écrire laissait en revanche sans nom les contacts créés par
		   la newsletter, et leur reçu fiscal serait alors incomplet. Remplir les
		   seuls champs vides traite ce cas sans rien détruire.

		   Un échec ici ne doit pas faire perdre le don, pour la même raison que
		   pour l'adresse plus bas. */
		if (contactExistant) {
			try {
				const fiche = await callApi4<NomRecord>('Contact', 'get', {
					select: ['first_name', 'last_name'],
					where: [['id', '=', contactId]],
					limit: 1
				})
				const actuel = fiche.values?.[0]
				const manquants: Record<string, string> = {}
				if (actuel && !actuel.first_name?.trim()) {
					manquants.first_name = data.prenom.trim()
				}
				if (actuel && !actuel.last_name?.trim()) {
					manquants.last_name = data.nom.trim()
				}
				if (Object.keys(manquants).length > 0) {
					await callApi4('Contact', 'update', {
						where: [['id', '=', contactId]],
						values: manquants
					})
				}
			} catch (nomError) {
				console.error(
					`[don-virement] nom non complété pour le contact ${contactId.toString()} :`,
					nomError
				)
			}
		}

		/* Adresse principale du contact. Les jetons du reçu lisent l'adresse
		   primaire : on met donc à jour celle qui existe déjà plutôt que d'en
		   empiler une seconde, qui ne serait pas celle que le reçu affiche.

		   Un échec ici ne doit pas faire perdre le don : le donateur a déjà
		   validé, et une contribution sans adresse se complète à la main avant
		   validation, alors qu'un don refusé est perdu. On journalise donc et on
		   poursuit. */
		try {
			const existingAddress = await callApi4<AddressRecord>('Address', 'get', {
				select: ['id'],
				where: [
					['contact_id', '=', contactId],
					['is_primary', '=', true]
				],
				orderBy: { id: 'ASC' },
				limit: 1
			})

			const addressValues = {
				contact_id: contactId,
				street_address: adresse,
				supplemental_address_1: data.complement?.trim() || null,
				postal_code: codePostal,
				city: ville,
				'country_id:name': paysCivicrm,
				is_primary: true,
				'location_type_id:label': 'Domicile'
			}

			if (existingAddress.count && existingAddress.values && existingAddress.values.length > 0) {
				await callApi4('Address', 'update', {
					where: [['id', '=', existingAddress.values[0].id]],
					values: addressValues
				})
			} else {
				await callApi4('Address', 'create', { values: addressValues })
			}
		} catch (addressError) {
			console.error(
				`[don-virement] adresse non enregistrée pour le contact ${contactId.toString()} (référence ${reference}) :`,
				addressError
			)
		}

		// Create the contribution as Pending
		await callApi4('Contribution', 'create', {
			values: {
				contact_id: contactId,
				'financial_type_id:label': 'Don',
				total_amount: data.montant,
				'contribution_status_id:name': 'Pending',
				'payment_instrument_id:label': 'Virement bancaire',
				source: 'Virement bancaire - Site web',
				trxn_id: reference
			}
		})

		// La référence doit remonter au donateur : c'est elle qu'il reporte dans le
		// libellé du virement, et elle seule permet ensuite de rapprocher le
		// virement reçu de la contribution Pending côté CiviCRM.
		return json({ success: true, reference })
	} catch (error) {
		console.error('[don-virement] error:', error)
		return json(
			{
				success: false,
				error: 'Une erreur est survenue. Veuillez réessayer ou nous contacter directement.'
			},
			{ status: 500 }
		)
	}
}
