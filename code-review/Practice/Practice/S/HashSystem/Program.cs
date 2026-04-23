using System;
using System.IO;
using HashSystem.Models;
using HashSystem.Services;

namespace HashSystem
{
    /// <summary>
    /// Главная программа, демонстрирует работу всех сервисов
    /// </summary>
    internal class Program
    {
        /// <summary>
        /// Точка входа в приложение
        /// </summary>
        static void Main(string[] args)
        {
            var hashService = new HashService();
            var userService = new UserService(hashService);
            var integrityService = new FileIntegrityService(hashService);
            var storageService = new StorageService();

            try
            {
                Console.WriteLine("\t1. Регистрация пользователей");
                userService.RegisterUser("alice", "P@ssw0rd!");
                userService.RegisterUser("bob", "Secure#99");
                userService.RegisterUser("locked_user", "pass12345");
                Console.WriteLine("Пользователи зарегистрированы.");

                Console.WriteLine("\n\t2. Успешная верификация");
                bool aliceOk = userService.VerifyPassword("alice", "P@ssw0rd!");
                Console.WriteLine($"alice верный пароль: {aliceOk}");

                Console.WriteLine("\n\t3. Имитация блокировки (6 неверных попыток)");
                for (int i = 0; i < 6; i++)
                {
                    try
                    {
                        Console.Write($"Попытка {i + 1} входа для locked_user... ");
                        userService.VerifyPassword("locked_user", "wrong_pass");
                        Console.WriteLine("Успешно");
                    }
                    catch (InvalidOperationException)
                    {
                        Console.WriteLine("Отказано");
                    }
                }

                Console.WriteLine("\n\t4. Проверка заблокированного аккаунта");
                try
                {
                    userService.VerifyPassword("locked_user", "pass12345");
                }
                catch (InvalidOperationException ex)
                {
                    Console.WriteLine($"{ex.Message}");
                }

                Console.WriteLine($"\n\t5. Статистика");
                Console.WriteLine($"Заблокировано пользователей: {userService.CountLockedUsers()}");

                Console.WriteLine("\n\t6. Смена пароля");
                userService.ChangePassword("bob", "Secure#99", "NewSecure#1");
                Console.WriteLine($"Пароль bob изменён. Проверка: {userService.VerifyPassword("bob", "NewSecure#1")}");

                Console.WriteLine("\n\t7. Целостность файлов");
                string testFile = "integrity_test.txt";
                File.WriteAllText(testFile, "Original Data");
                var record = integrityService.RegisterFile(testFile, "SHA256");
                Console.WriteLine($"Зарегистрирован: {record}");

                Console.WriteLine($"Проверка (без изменений): {integrityService.VerifyFile(testFile)}");

                File.WriteAllText(testFile, "Modified Data!");
                try
                {
                    integrityService.VerifyFile(testFile);
                }
                catch (DataMisalignedException ex)
                {
                    Console.WriteLine($"Обнаружено изменение: {ex.Message}");
                }
                finally
                {
                    if (File.Exists(testFile)) File.Delete(testFile);
                }

                Console.WriteLine("\n\t8. Сохранение и загрузка данных");
                Directory.CreateDirectory("Data");
                storageService.SaveCredentials("Data/users.txt", userService.GetAll());
                storageService.SaveFileRecords("Data/records.txt", integrityService.GetAll());
                storageService.SaveLogs("Data/logs.txt", hashService.GetLogs());
                Console.WriteLine("Данные сохранены.");

                var loadedUsers = storageService.LoadCredentials("Data/users.txt");
                var loadedRecs = storageService.LoadFileRecords("Data/records.txt");
                Console.WriteLine($"Загружено пользователей: {loadedUsers.Count}, записей файлов: {loadedRecs.Count}");

                Console.WriteLine("\n\t9. Журнал операций");
                foreach (var log in hashService.GetLogs())
                    Console.WriteLine(log);

                Console.WriteLine("\nГотово. Все сценарии выполнены успешно.");
            }
            catch (Exception ex)
            {
                Console.ForegroundColor = ConsoleColor.Red;
                Console.WriteLine($"\nКритическая ошибка: {ex.Message}");
                Console.ResetColor();
            }
        }
    }
}