import { Test, TestingModule } from '@nestjs/testing'
import { AppController } from './app.controller'
import { AppService } from './app.service'

// The package ships ES modules only, which Jest does not load.
jest.mock('@thallesp/nestjs-better-auth', () => ({ AllowAnonymous: () => () => undefined }))

describe('AppController', () => {
  let appController: AppController

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService]
    }).compile()

    appController = app.get<AppController>(AppController)
  })

  describe('root', () => {
    it('answers with a greeting', () => {
      expect(appController.getHello()).toBe('hello')
    })
  })
})
