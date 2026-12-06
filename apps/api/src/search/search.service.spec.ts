import { SearchService } from './search.service'

afterEach(() => jest.restoreAllMocks())

it('sends tool results as a user turn and preserves the original Gemini tool call', async () => {
  const query = 'Find my travel notes'
  const modelTurn = {
    role: 'model',
    parts: [
      {
        functionCall: { id: 'call-1', name: 'queryNotes', args: { query: 'travel' } },
        thoughtSignature: 'test-signature'
      }
    ]
  }
  const note = { id: 1, title: 'Travel plans', tags: [] }
  const findMany = jest.fn().mockResolvedValue([note])
  const fetchMock = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json({ candidates: [{ content: modelTurn }] }))
    .mockResolvedValueOnce(
      Response.json({ candidates: [{ content: { parts: [{ text: 'I found Travel plans.' }] } }] })
    )
  const service = new SearchService(
    { note: { findMany } } as never,
    { get: () => 'test-key' } as never,
    { todayOf: async () => '2026-12-06' } as never
  )

  const result = await service.ask('user-1', query, 'notes')

  expect(findMany).toHaveBeenCalledWith(
    expect.objectContaining({ where: { userId: 'user-1', deletedAt: null } })
  )
  expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body)).contents).toEqual([
    { role: 'user', parts: [{ text: query }] },
    modelTurn,
    {
      role: 'user',
      parts: [
        { functionResponse: { id: 'call-1', name: 'queryNotes', response: { result: [note] } } }
      ]
    }
  ])
  expect(result.answer).toBe('I found Travel plans.')
  expect(result.references).toMatchObject([{ id: '1', type: 'note', title: note.title }])
})
