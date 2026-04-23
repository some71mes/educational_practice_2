using System;
using System.Collections.Generic;
using HashSystem.Models;

namespace HashSystem.Services
{
    /// <summary>
    /// Управление пользователями: регистрация, вход, смена пароля, блокировка
    /// </summary>
    public class UserService
    {
        private List<UserCredential> _users = new List<UserCredential>();
        private readonly HashService _hashService;
        private const string DefaultAlgorithm = "SHA256";

        /// <summary>
        /// Конструктор, требует HashService
        /// </summary>
        /// <param name="hashService">Сервис хеширования</param>
        /// <exception cref="ArgumentNullException">Если hashService = null</exception>
        public UserService(HashService hashService) =>
            _hashService = hashService ?? throw new ArgumentNullException(nameof(hashService));

        /// <summary>
        /// Регистрирует нового пользователя
        /// </summary>
        /// <param name="username">Логин</param>
        /// <param name="password">Пароль</param>
        /// <exception cref="ArgumentNullException">Логин или пароль пустые</exception>
        /// <exception cref="InvalidOperationException">Пользователь уже существует</exception>
        public void RegisterUser(string username, string password)
        {
            if (string.IsNullOrWhiteSpace(username) || string.IsNullOrWhiteSpace(password))
                throw new ArgumentNullException("Логин и пароль не могут быть пустыми");

            if (_users.Exists(u => string.Equals(u.Username, username, StringComparison.OrdinalIgnoreCase)))
                throw new InvalidOperationException($"Пользователь {username} уже существует");

            string salt = _hashService.GenerateSalt();
            string hash = _hashService.HashWithSalt(password, salt, DefaultAlgorithm);

            _users.Add(new UserCredential(username.Trim(), hash, salt, DefaultAlgorithm));
            _hashService.LogOperation(Guid.NewGuid().ToString(), "RegisterUser",
                                     DefaultAlgorithm, username, hash, true);
        }

        /// <summary>
        /// Проверяет пароль при входе.
        /// </summary>
        /// <param name="username">Логин</param>
        /// <param name="password">Пароль</param>
        /// <returns>True, если пароль верный</returns>
        /// <exception cref="InvalidOperationException">Пользователь не найден или аккаунт заблокирован</exception>
        public bool VerifyPassword(string username, string password)
        {
            var user = _users.Find(u => string.Equals(u.Username, username, StringComparison.OrdinalIgnoreCase));
            if (user == null) throw new InvalidOperationException($"Пользователь {username} не найден");
            if (user.IsLocked) throw new InvalidOperationException($"Аккаунт {username} заблокирован");

            bool isValid = _hashService.VerifyWithSalt(password, user.Salt,
                                                      user.PasswordHash, user.Algorithm);

            if (!isValid)
                user.RegisterFailedAttempt();
            else
            {
                user.ResetFailedAttempts();
                user.LastLoginAt = DateTime.Now;
            }

            _hashService.LogOperation(Guid.NewGuid().ToString(), "VerifyPassword",
                                     user.Algorithm, username, user.PasswordHash, isValid,
                                     isValid ? null : "Неверный пароль");
            return isValid;
        }

        /// <summary>
        /// Меняет пароль пользователя
        /// </summary>
        /// <param name="username">Логин</param>
        /// <param name="oldPassword">Старый пароль</param>
        /// <param name="newPassword">Новый пароль</param>
        /// <exception cref="InvalidOperationException">Неверный текущий пароль</exception>
        public void ChangePassword(string username, string oldPassword, string newPassword)
        {
            if (!VerifyPassword(username, oldPassword))
                throw new InvalidOperationException("Неверный текущий пароль");

            var user = _users.Find(u => string.Equals(u.Username, username, StringComparison.OrdinalIgnoreCase));
            string salt = _hashService.GenerateSalt();
            user.PasswordHash = _hashService.HashWithSalt(newPassword, salt, DefaultAlgorithm);
            user.Salt = salt;

            _hashService.LogOperation(Guid.NewGuid().ToString(), "ChangePassword",
                                     DefaultAlgorithm, username, user.PasswordHash, true);
        }

        /// <summary>
        /// Находит пользователя по логину
        /// </summary>
        /// <param name="username">Логин</param>
        /// <returns>Запись пользователя или null</returns>
        public UserCredential GetUser(string username) =>
            _users.Find(u => string.Equals(u.Username, username, StringComparison.OrdinalIgnoreCase));

        /// <summary>
        /// Возвращает количество заблокированных пользователей
        /// </summary>
        /// <returns>Число заблокированных аккаунтов</returns>
        public int CountLockedUsers()
        {
            int count = 0;
            foreach (var u in _users)
                if (u.IsLocked) count++;
            return count;
        }

        /// <summary>
        /// Возвращает список всех пользователей
        /// </summary>
        /// <returns>Список всех записей</returns>
        public List<UserCredential> GetAll() => _users;
    }
}