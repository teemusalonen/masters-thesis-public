package com.springboot.springboot.services;


import java.util.List;

import org.springframework.stereotype.Service;

import com.springboot.springboot.models.User;
import com.springboot.springboot.repositories.UserRepository;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public List<User> serialize(List<User> users) {
        return userRepository.insert(users);
    }

}
